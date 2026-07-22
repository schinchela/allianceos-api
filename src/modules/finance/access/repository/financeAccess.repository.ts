type FinanceD1Database = D1Database;

export type FinanceUserAccessRecord = {
  financeUserId: string;
  tenantId: string;
  financeTenantId: string;
  platformUserId: string;
  financeCode: string;
  displayName: string;
  defaultOrganizationId: string | null;
  financeRoleCode: string;
  approvalLevel: number;
  postingLimit: number | null;
  status: string;
};

export type FinanceOrganizationAccessRecord = {
  organizationId: string;
  accessLevel: string;
};

export class FinanceAccessRepository {
  constructor(private readonly db: FinanceD1Database) {}

  async findFinanceTenantByCode(tenantCode: string): Promise<{
    id: string;
    tenantCode: string;
    status: string;
  } | null> {
    const row = await this.db
      .prepare(
        `
        SELECT
          id,
          tenant_code AS tenantCode,
          status
        FROM finance_tenants
        WHERE tenant_code = ?
        LIMIT 1
        `,
      )
      .bind(tenantCode)
      .first<{
        id: string;
        tenantCode: string;
        status: string;
      }>();

    return row ?? null;
  }

  async findFinanceUser(params: {
  tenantId: string;
  financeTenantId: string;
  platformUserId: string;
}): Promise<FinanceUserAccessRecord | null> {
  const result = await this.db
    .prepare(
      `
      SELECT
        id,
        tenant_id,
        finance_tenant_id,
        platform_user_id,
        finance_code,
        display_name,
        default_organization_id,
        finance_role_code,
        approval_level,
        posting_limit,
        status
      FROM finance_users
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND platform_user_id = ?
      LIMIT 1
      `,
    )
    .bind(
      params.tenantId.trim(),
      params.financeTenantId.trim(),
      params.platformUserId.trim(),
    )
    .all<any>();

  const row = result.results?.[0];

  if (!row) {
  throw new Error(
    `Finance user not found for tenantId=${params.tenantId}, financeTenantId=${params.financeTenantId}, platformUserId=${params.platformUserId}`,
  );
}

  return {
    financeUserId: row.id,
    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    platformUserId: row.platform_user_id,
    financeCode: row.finance_code,
    displayName: row.display_name,
    defaultOrganizationId: row.default_organization_id,
    financeRoleCode: row.finance_role_code,
    approvalLevel: Number(row.approval_level || 0),
    postingLimit: row.posting_limit,
    status: row.status,
  };
}

  async listOrganizationAccess(params: {
    tenantId: string;
    financeTenantId: string;
    financeUserId: string;
  }): Promise<FinanceOrganizationAccessRecord[]> {
    const result = await this.db
      .prepare(
        `
        SELECT
          organization_id AS organizationId,
          access_level AS accessLevel
        FROM finance_user_organization_access
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND finance_user_id = ?
          AND status = 'ACTIVE'
        ORDER BY organization_id
        `,
      )
      .bind(params.tenantId, params.financeTenantId, params.financeUserId)
      .all<FinanceOrganizationAccessRecord>();

    return result.results ?? [];
  }

  async listRolePermissions(params: {
    tenantId: string;
    financeTenantId: string;
    roleCode: string;
  }): Promise<string[]> {
    const result = await this.db
      .prepare(
        `
        SELECT permission_code AS permissionCode
        FROM finance_role_permissions
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND role_code = ?
          AND status = 'ACTIVE'
        ORDER BY permission_code
        `,
      )
      .bind(params.tenantId, params.financeTenantId, params.roleCode)
      .all<{ permissionCode: string }>();

    return (result.results ?? []).map((row) => row.permissionCode);
  }
}