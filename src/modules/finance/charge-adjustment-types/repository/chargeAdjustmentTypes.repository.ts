import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import {
  mapChargeAdjustmentTypeRow,
  type ChargeAdjustmentTypeEntity,
  type ChargeAdjustmentTypeRow,
} from "../entities/chargeAdjustmentTypes.entity";
import type {
  ChargeAdjustmentEffect,
  ChargeAdjustmentStatus,
  FinanceD1Database,
} from "../types/chargeAdjustmentTypes.types";

export interface ChargeAdjustmentTypeListFilters {
  status?: ChargeAdjustmentStatus;
  effect?: ChargeAdjustmentEffect;
  transactionType?: string;
}

export class ChargeAdjustmentTypesRepository extends BaseFinanceRepository {
  public constructor(db: FinanceD1Database) {
    super(db);
  }

  public async resolvePublicContext(
    tenantCode: string,
    organizationId: string,
  ) {
    return this.resolveContext(tenantCode, organizationId);
  }

  public async findById(
    financeTenantId: string,
    organizationId: string,
    id: string,
  ): Promise<ChargeAdjustmentTypeEntity | null> {
    const row = await this.first<ChargeAdjustmentTypeRow>(
      `SELECT *
       FROM finance_charge_adjustment_types
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, id],
    );
    return row ? mapChargeAdjustmentTypeRow(row) : null;
  }

  public async findByCode(
    financeTenantId: string,
    organizationId: string,
    code: string,
  ): Promise<ChargeAdjustmentTypeEntity | null> {
    const row = await this.first<ChargeAdjustmentTypeRow>(
      `SELECT *
       FROM finance_charge_adjustment_types
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND code = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, code],
    );
    return row ? mapChargeAdjustmentTypeRow(row) : null;
  }

  public async findPostingAccount(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<{
    id: string;
    status: string;
    posting_allowed: number;
  } | null> {
    return this.first(
      `SELECT id, status, posting_allowed
       FROM finance_accounts
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, accountId],
    );
  }

  public async list(
    financeTenantId: string,
    organizationId: string,
    filters: ChargeAdjustmentTypeListFilters,
  ): Promise<ChargeAdjustmentTypeEntity[]> {
    const where = [
      "finance_tenant_id = ?",
      "organization_id = ?",
      "deleted_at IS NULL",
    ];
    const bindings: Array<string | number> = [
      financeTenantId,
      organizationId,
    ];
    if (filters.status) {
      where.push("status = ?");
      bindings.push(filters.status);
    }
    if (filters.effect) {
      where.push("effect = ?");
      bindings.push(filters.effect);
    }
    if (filters.transactionType) {
      where.push("allowed_transaction_types_json LIKE ?");
      bindings.push(`%"${filters.transactionType}"%`);
    }
    const rows = await this.all<ChargeAdjustmentTypeRow>(
      `SELECT *
       FROM finance_charge_adjustment_types
       WHERE ${where.join(" AND ")}
       ORDER BY effect ASC, name ASC, code ASC`,
      bindings,
    );
    return rows.map(mapChargeAdjustmentTypeRow);
  }

  public async create(input: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    code: string;
    name: string;
    description: string | null;
    effect: string;
    applicabilityLevel: string;
    calculationBasis: string;
    taxableValueImpact: boolean;
    taxSequence: string;
    defaultPostingAccountId: string | null;
    postingOrientation: string;
    allowedTransactionTypes: string[];
    taxCode: string | null;
    approvalRequired: boolean;
    effectiveFrom: string | null;
    effectiveTo: string | null;
    metadata: Record<string, unknown> | null;
    userId: string | null;
    now: string;
  }): Promise<ChargeAdjustmentTypeEntity> {
    await this.run(
      `INSERT INTO finance_charge_adjustment_types (
        id, finance_tenant_id, organization_id, code, name, description,
        effect, applicability_level, calculation_basis, taxable_value_impact,
        tax_sequence, default_posting_account_id, posting_orientation,
        allowed_transaction_types_json, tax_code, approval_required,
        effective_from, effective_to, metadata_json, status,
        created_at, created_by, updated_at, updated_by, version
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        'ACTIVE', ?, ?, ?, ?, 1
      )`,
      [
        input.id,
        input.financeTenantId,
        input.organizationId,
        input.code,
        input.name,
        input.description,
        input.effect,
        input.applicabilityLevel,
        input.calculationBasis,
        input.taxableValueImpact ? 1 : 0,
        input.taxSequence,
        input.defaultPostingAccountId,
        input.postingOrientation,
        JSON.stringify(input.allowedTransactionTypes),
        input.taxCode,
        input.approvalRequired ? 1 : 0,
        input.effectiveFrom,
        input.effectiveTo,
        input.metadata ? JSON.stringify(input.metadata) : null,
        input.now,
        input.userId,
        input.now,
        input.userId,
      ],
    );
    return this.findById(
      input.financeTenantId,
      input.organizationId,
      input.id,
    ) as Promise<ChargeAdjustmentTypeEntity>;
  }

  public async update(input: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    expectedVersion: number;
    values: Record<string, unknown>;
    userId: string | null;
    now: string;
  }): Promise<ChargeAdjustmentTypeEntity | null> {
    const mapping: Record<string, string> = {
      code: "code",
      name: "name",
      description: "description",
      effect: "effect",
      applicabilityLevel: "applicability_level",
      calculationBasis: "calculation_basis",
      taxableValueImpact: "taxable_value_impact",
      taxSequence: "tax_sequence",
      defaultPostingAccountId: "default_posting_account_id",
      postingOrientation: "posting_orientation",
      allowedTransactionTypes: "allowed_transaction_types_json",
      taxCode: "tax_code",
      approvalRequired: "approval_required",
      effectiveFrom: "effective_from",
      effectiveTo: "effective_to",
      metadata: "metadata_json",
      status: "status",
    };
    const booleans = new Set(["taxableValueImpact", "approvalRequired"]);
    const jsons = new Set(["allowedTransactionTypes", "metadata"]);
    const columns: string[] = [];
    const bindings: Array<string | number | null> = [];
    for (const [key, column] of Object.entries(mapping)) {
      if (!(key in input.values)) continue;
      let value = input.values[key];
      if (booleans.has(key)) value = value ? 1 : 0;
      if (jsons.has(key)) value = value === null ? null : JSON.stringify(value);
      columns.push(`${column} = ?`);
      bindings.push(value as string | number | null);
    }
    if (columns.length === 0) {
      return this.findById(
        input.financeTenantId,
        input.organizationId,
        input.id,
      );
    }
    columns.push("updated_at = ?", "updated_by = ?", "version = version + 1");
    bindings.push(
      input.now,
      input.userId,
      input.financeTenantId,
      input.organizationId,
      input.id,
      input.expectedVersion,
    );
    const result = await this.run(
      `UPDATE finance_charge_adjustment_types
       SET ${columns.join(", ")}
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND version = ?
         AND deleted_at IS NULL`,
      bindings,
    );
    if ((result.meta?.changes ?? 0) === 0) return null;
    return this.findById(
      input.financeTenantId,
      input.organizationId,
      input.id,
    );
  }

  public async archive(
    financeTenantId: string,
    organizationId: string,
    id: string,
    expectedVersion: number,
    userId: string | null,
    now: string,
  ): Promise<boolean> {
    const result = await this.run(
      `UPDATE finance_charge_adjustment_types
       SET deleted_at = ?, deleted_by = ?, updated_at = ?, updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND version = ?
         AND deleted_at IS NULL`,
      [
        now,
        userId,
        now,
        userId,
        financeTenantId,
        organizationId,
        id,
        expectedVersion,
      ],
    );
    return (result.meta?.changes ?? 0) > 0;
  }
}
