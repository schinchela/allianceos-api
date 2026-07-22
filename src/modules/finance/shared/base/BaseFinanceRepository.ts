import { FinanceConflictError } from "../exceptions/FinanceConflictError";
import { FinanceNotFoundError } from "../exceptions/FinanceNotFoundError";

export interface FinanceD1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface FinanceTenantContext {
  financeTenantId: string;
  tenantCode: string;
  status: string;
}

export interface FinanceOrganizationContext {
  organizationId: string;
  financeTenantId: string;
  organizationCode: string;
  organizationName: string;
  status: string;
}

export interface FinanceResolvedContext {
  tenant: FinanceTenantContext;
  organization: FinanceOrganizationContext;
}

export interface SoftDeleteRecord {
  tableName: string;
  id: string;
  financeTenantId: string;
  organizationId?: string;
  userId: string | null;
  now: string;
}


export abstract class BaseFinanceRepository {
  protected constructor(protected readonly db: FinanceD1Database) {}

  protected async first<T>(
    query: string,
    bindings: Array<string | number | null>,
  ): Promise<T | null> {
    const statement = this.db.prepare(query).bind(...bindings);
    const row = await statement.first<T>();
    return row ?? null;
  }

  protected async all<T>(
    query: string,
    bindings: Array<string | number | null>,
  ): Promise<T[]> {
    const statement = this.db.prepare(query).bind(...bindings);
    const result = await statement.all<T>();
    return result.results ?? [];
  }

  protected async run(
    query: string,
    bindings: Array<string | number | null>,
  ): Promise<D1Result> {
    const statement = this.db.prepare(query).bind(...bindings);
    return statement.run();
  }

  protected normalizeTenantCode(tenantCode: string): string {
    return tenantCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60);
  }

  protected normalizeCode(value: string): string {
    return value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 80);
  }

  protected async findFinanceTenantByCode(
    tenantCode: string,
  ): Promise<FinanceTenantContext | null> {
    const normalizedTenantCode = this.normalizeTenantCode(tenantCode || "default");

    const row = await this.first<{
      id: string;
      tenant_code: string;
      status: string;
    }>(
      `SELECT id, tenant_code, status
       FROM finance_tenants
       WHERE tenant_code = ?
         AND deleted_at IS NULL`,
      [normalizedTenantCode],
    );

    if (!row) return null;

    return {
      financeTenantId: row.id,
      tenantCode: row.tenant_code,
      status: row.status,
    };
  }

  protected async getFinanceTenantByCode(
    tenantCode: string,
  ): Promise<FinanceTenantContext> {
    const tenant = await this.findFinanceTenantByCode(tenantCode);

    if (!tenant) {
      throw new FinanceNotFoundError("Finance tenant is not initialized.");
    }

    if (tenant.status === "SUSPENDED") {
      throw new FinanceConflictError("Finance tenant is suspended.");
    }

    return tenant;
  }
    protected async findOrganization(
    financeTenantId: string,
    organizationId: string,
  ): Promise<FinanceOrganizationContext | null> {
    const row = await this.first<{
      id: string;
      finance_tenant_id: string;
      organization_code: string;
      organization_name: string;
      status: string;
    }>(
      `SELECT
          id,
          finance_tenant_id,
          organization_code,
          organization_name,
          status
       FROM finance_organizations
       WHERE finance_tenant_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId],
    );

    if (!row) {
      return null;
    }

    return {
      organizationId: row.id,
      financeTenantId: row.finance_tenant_id,
      organizationCode: row.organization_code,
      organizationName: row.organization_name,
      status: row.status,
    };
  }

  protected async getOrganization(
    financeTenantId: string,
    organizationId: string,
  ): Promise<FinanceOrganizationContext> {
    const organization = await this.findOrganization(
      financeTenantId,
      organizationId,
    );

    if (!organization) {
      throw new FinanceNotFoundError("Finance organization not found.");
    }

    if (organization.status !== "ACTIVE") {
      throw new FinanceConflictError(
        "Finance organization is not active.",
      );
    }

    return organization;
  }

  protected async resolveContext(
    tenantCode: string,
    organizationId: string,
  ): Promise<FinanceResolvedContext> {
    const tenant = await this.getFinanceTenantByCode(tenantCode);

    const organization = await this.getOrganization(
      tenant.financeTenantId,
      organizationId,
    );

    return {
      tenant,
      organization,
    };
  }

  protected async softDelete(record: SoftDeleteRecord): Promise<void> {
    const where: string[] = [
      "finance_tenant_id = ?",
      "id = ?",
      "deleted_at IS NULL",
    ];

    const bindings: Array<string | number | null> = [
      record.now,
      record.userId,
      record.now,
      record.userId,
      record.financeTenantId,
    ];

    if (record.organizationId) {
      where.splice(1, 0, "organization_id = ?");
      bindings.push(record.organizationId);
    }

    bindings.push(record.id);

    await this.run(
      `
      UPDATE ${record.tableName}
      SET
        deleted_at = ?,
        deleted_by = ?,
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE ${where.join(" AND ")}
      `,
      bindings,
    );
  }

  protected ensureFound<T>(
    entity: T | null,
    message: string,
  ): T {
    if (!entity) {
      throw new FinanceNotFoundError(message);
    }

    return entity;
  }

  protected ensure(
    condition: boolean,
    message: string,
  ): void {
    if (!condition) {
      throw new FinanceConflictError(message);
    }
  }
    protected async exists(
    tableName: string,
    id: string,
    financeTenantId: string,
    organizationId?: string,
  ): Promise<boolean> {
    let query = `
      SELECT 1
      FROM ${tableName}
      WHERE finance_tenant_id = ?
    `;

    const bindings: Array<string | number | null> = [financeTenantId];

    if (organizationId) {
      query += " AND organization_id = ?";
      bindings.push(organizationId);
    }

    query += `
      AND id = ?
      AND deleted_at IS NULL
      LIMIT 1
    `;

    bindings.push(id);

    const row = await this.first<{ value: number }>(query, bindings);

    return row !== null;
  }

  protected async count(
    tableName: string,
    financeTenantId: string,
    organizationId?: string,
  ): Promise<number> {
    let query = `
      SELECT COUNT(*) AS count
      FROM ${tableName}
      WHERE finance_tenant_id = ?
    `;

    const bindings: Array<string | number | null> = [financeTenantId];

    if (organizationId) {
      query += " AND organization_id = ?";
      bindings.push(organizationId);
    }

    query += " AND deleted_at IS NULL";

    const row = await this.first<{ count: number }>(query, bindings);

    return row?.count ?? 0;
  }

  protected async incrementVersion(
    tableName: string,
    id: string,
    financeTenantId: string,
    organizationId: string | null,
    userId: string | null,
    now: string,
  ): Promise<void> {
    let query = `
      UPDATE ${tableName}
      SET
        updated_at = ?,
        updated_by = ?,
        version = version + 1
      WHERE finance_tenant_id = ?
    `;

    const bindings: Array<string | number | null> = [
      now,
      userId,
      financeTenantId,
    ];

    if (organizationId) {
      query += " AND organization_id = ?";
      bindings.push(organizationId);
    }

    query += `
      AND id = ?
      AND deleted_at IS NULL
    `;

    bindings.push(id);

    await this.run(query, bindings);
  }

  protected boolToInt(value: boolean): number {
    return value ? 1 : 0;
  }

  protected intToBool(value: unknown): boolean {
    return Number(value) === 1;
  }

  protected nullableString(value: unknown): string | null {
    if (value === null || value === undefined) {
      return null;
    }

    const normalized = String(value).trim();

    return normalized.length === 0 ? null : normalized;
  }

  protected normalizeStatus(value: string): string {
    return value.trim().toUpperCase();
  }

  protected parseJsonObject(
  value: string | null | undefined,
): Record<string, unknown> | undefined {
  if (!value) {
    return undefined;
  }

  try {
    return JSON.parse(value) as Record<string, unknown>;
  }
  catch {
    return undefined;
  }
}

protected stringifyJsonObject(
  value?: Record<string, unknown>,
): string | null {
  return value ? JSON.stringify(value) : null;
}

protected nullableNumber(value: unknown): number | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : undefined;
}
  public get database(): FinanceD1Database {
  return this.db;
}
}