const FINANCE_ADMIN_PERMISSIONS = [
  "finance.access",
  "finance.admin.view",
  "finance.admin.manage_users",
  "finance.admin.manage_roles",
  "finance.organization.view",
  "finance.organization.manage",
  "finance.coa.view",
  "finance.coa.create",
  "finance.coa.update",
  "finance.coa.delete",
  "finance.coa.import",
  "finance.coa.export",
  "finance.financial_year.view",
  "finance.financial_year.create",
  "finance.financial_year.update",
  "finance.financial_year.delete",
  "finance.financial_year.open",
  "finance.financial_year.close",
  "finance.period.view",
  "finance.period.open",
  "finance.period.close",
  "finance.period.lock",
  "finance.voucher.view",
  "finance.voucher.create",
  "finance.voucher.update",
  "finance.voucher.delete",
  "finance.voucher.post",
  "finance.voucher.approve",
  "finance.voucher.cancel",
  "finance.gl.view",
  "finance.reports.view",
];

const FINANCE_VIEWER_PERMISSIONS = [
  "finance.access",
  "finance.organization.view",
  "finance.coa.view",
  "finance.financial_year.view",
  "finance.period.view",
  "finance.voucher.view",
  "finance.gl.view",
  "finance.reports.view",
];

export class AccessMatrixService {
  constructor(private db: D1Database) {}

  async getUserAccess(associationId: string, userId: string) {
    const [moduleAccess, governanceAccess, adminFunctionAccess] =
      await Promise.all([
        this.listUserModuleAccess(associationId, userId),
        this.listUserGovernanceAccess(associationId, userId),
        this.listUserAdminFunctionAccess(associationId, userId),
      ]);

    return {
      userId,
      moduleAccess,
      governanceAccess,
      adminFunctionAccess,
    };
  }

  async listAccessOptions(associationId: string) {
    const modules = await this.db
      .prepare(
        `
        SELECT
          pm.module_key,
          pm.module_name,
          pm.description,
          COALESCE(am.is_enabled, pm.is_active) AS is_enabled
        FROM platform_modules pm
        LEFT JOIN association_modules am
          ON am.module_key = pm.module_key
          AND am.association_id = ?
        WHERE pm.is_active = 1
        ORDER BY pm.sort_order, pm.module_name
        `,
      )
      .bind(associationId)
      .all();

    return {
      modules: modules.results || [],

      governanceDomains: [
        { key: "MEMBERSHIP", label: "Membership Governance" },
        { key: "HRM", label: "HR Governance" },
        { key: "FINANCE", label: "Finance Governance" },
        { key: "EVENTS", label: "Events Governance" },
        { key: "ADMINISTRATION", label: "Administration Governance" },
        { key: "AUDIT", label: "Finance Audit" },
      ],

      adminFunctions: [
        { key: "MY_TASKS", label: "My Tasks" },
        { key: "APPROVAL_CENTER", label: "Approval Center" },
        { key: "WORKFLOW_DESIGNER", label: "Workflow Designer" },
        { key: "DELEGATION_MATRIX", label: "Delegation Matrix" },
        { key: "ESCALATION_ENGINE", label: "Escalation Engine" },
        { key: "AUDIT_CENTER", label: "Audit Center" },
        { key: "ADMIN_SETTINGS", label: "Administration Settings" },
        { key: "DATABASE_DOCTOR", label: "Database Doctor" },
        { key: "ACCESS_MATRIX", label: "Access Matrix" },
      ],
    };
  }

  async saveUserModuleAccess(
    associationId: string,
    userId: string,
    items: any[],
    grantedByUserId?: string,
  ) {
    await this.db
      .prepare(
        `
        UPDATE user_module_access
        SET is_active = 0,
            updated_at = CURRENT_TIMESTAMP
        WHERE association_id = ?
          AND user_id = ?
        `,
      )
      .bind(associationId, userId)
      .run();

    for (const item of items || []) {
      await this.db
        .prepare(
          `
          INSERT INTO user_module_access (
            id,
            association_id,
            user_id,
            module_key,
            can_view,
            can_manage,
            granted_by_user_id,
            granted_at,
            is_active,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT(association_id, user_id, module_key)
          DO UPDATE SET
            can_view = excluded.can_view,
            can_manage = excluded.can_manage,
            granted_by_user_id = excluded.granted_by_user_id,
            granted_at = CURRENT_TIMESTAMP,
            is_active = 1,
            updated_at = CURRENT_TIMESTAMP
          `,
        )
        .bind(
          crypto.randomUUID(),
          associationId,
          userId,
          item.module_key,
          item.can_view === false ? 0 : 1,
          item.can_manage ? 1 : 0,
          grantedByUserId || null,
        )
        .run();
    }

    await this.syncFinanceAccessFromModuleAccess(
      associationId,
      userId,
      items || [],
      grantedByUserId,
    );

    return this.listUserModuleAccess(associationId, userId);
  }

  async saveUserGovernanceAccess(
    associationId: string,
    userId: string,
    items: any[],
    grantedByUserId?: string,
  ) {
    await this.db
      .prepare(
        `
        UPDATE user_governance_access
        SET is_active = 0,
            updated_at = CURRENT_TIMESTAMP
        WHERE association_id = ?
          AND user_id = ?
        `,
      )
      .bind(associationId, userId)
      .run();

    for (const item of items || []) {
      await this.db
        .prepare(
          `
          INSERT INTO user_governance_access (
            id,
            association_id,
            user_id,
            governance_domain,
            can_view_tasks,
            can_approve,
            can_reject,
            can_escalate,
            granted_by_user_id,
            granted_at,
            is_active,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT(association_id, user_id, governance_domain)
          DO UPDATE SET
            can_view_tasks = excluded.can_view_tasks,
            can_approve = excluded.can_approve,
            can_reject = excluded.can_reject,
            can_escalate = excluded.can_escalate,
            granted_by_user_id = excluded.granted_by_user_id,
            granted_at = CURRENT_TIMESTAMP,
            is_active = 1,
            updated_at = CURRENT_TIMESTAMP
          `,
        )
        .bind(
          crypto.randomUUID(),
          associationId,
          userId,
          item.governance_domain,
          item.can_view_tasks === false ? 0 : 1,
          item.can_approve ? 1 : 0,
          item.can_reject ? 1 : 0,
          item.can_escalate ? 1 : 0,
          grantedByUserId || null,
        )
        .run();
    }

    return this.listUserGovernanceAccess(associationId, userId);
  }

  async saveUserAdminFunctionAccess(
    associationId: string,
    userId: string,
    items: any[],
    grantedByUserId?: string,
  ) {
    await this.db
      .prepare(
        `
        UPDATE user_admin_function_access
        SET is_active = 0,
            updated_at = CURRENT_TIMESTAMP
        WHERE association_id = ?
          AND user_id = ?
        `,
      )
      .bind(associationId, userId)
      .run();

    for (const item of items || []) {
      await this.db
        .prepare(
          `
          INSERT INTO user_admin_function_access (
            id,
            association_id,
            user_id,
            function_key,
            can_access,
            can_configure,
            granted_by_user_id,
            granted_at,
            is_active,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
          ON CONFLICT(association_id, user_id, function_key)
          DO UPDATE SET
            can_access = excluded.can_access,
            can_configure = excluded.can_configure,
            granted_by_user_id = excluded.granted_by_user_id,
            granted_at = CURRENT_TIMESTAMP,
            is_active = 1,
            updated_at = CURRENT_TIMESTAMP
          `,
        )
        .bind(
          crypto.randomUUID(),
          associationId,
          userId,
          item.function_key,
          item.can_access === false ? 0 : 1,
          item.can_configure ? 1 : 0,
          grantedByUserId || null,
        )
        .run();
    }

    return this.listUserAdminFunctionAccess(associationId, userId);
  }

  private async syncFinanceAccessFromModuleAccess(
    associationId: string,
    userId: string,
    items: any[],
    grantedByUserId?: string,
  ) {
    const financeItem = items.find(
      (item) => String(item.module_key || "").toUpperCase() === "FINANCE",
    );

    if (!financeItem || financeItem.can_view === false) {
      await this.deactivateFinanceUser(associationId, userId, grantedByUserId);
      return;
    }

    const financeTenant = await this.findFinanceTenant(associationId);

    if (!financeTenant) {
      return;
    }

    const organization = await this.findDefaultFinanceOrganization(financeTenant.id);

    if (!organization) {
      return;
    }

    const roleCode = financeItem.can_manage ? "FINANCE_ADMIN" : "VIEWER";

    await this.ensureFinanceRole(
      associationId,
      financeTenant.id,
      roleCode,
      financeItem.can_manage ? "Finance Administrator" : "Finance Viewer",
      financeItem.can_manage ? FINANCE_ADMIN_PERMISSIONS : FINANCE_VIEWER_PERMISSIONS,
      grantedByUserId,
    );

    const user = await this.findPlatformUser(userId);
    const displayName = user?.name || user?.email || "Finance User";

    const existingFinanceUser = await this.db
      .prepare(
        `
        SELECT id
        FROM finance_users
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND platform_user_id = ?
        LIMIT 1
        `,
      )
      .bind(associationId, financeTenant.id, userId)
      .first<{ id: string }>();

    const financeUserId = existingFinanceUser?.id || crypto.randomUUID();
    const financeCode =
      existingFinanceUser?.id ? null : await this.nextFinanceCode(associationId, financeTenant.id);

    if (existingFinanceUser) {
      await this.db
        .prepare(
          `
          UPDATE finance_users
          SET display_name = ?,
              default_organization_id = ?,
              finance_role_code = ?,
              approval_level = ?,
              posting_limit = ?,
              status = 'ACTIVE',
              updated_at = CURRENT_TIMESTAMP,
              updated_by = ?
          WHERE id = ?
          `,
        )
        .bind(
          displayName,
          organization.id,
          roleCode,
          financeItem.can_manage ? 999 : 0,
          null,
          grantedByUserId || null,
          financeUserId,
        )
        .run();
    } else {
      await this.db
        .prepare(
          `
          INSERT INTO finance_users (
            id,
            tenant_id,
            finance_tenant_id,
            platform_user_id,
            employee_id,
            finance_code,
            display_name,
            default_organization_id,
            default_cost_center_id,
            default_currency,
            default_location,
            finance_role_code,
            approval_level,
            posting_limit,
            status,
            created_at,
            created_by,
            updated_at,
            updated_by
          )
          VALUES (?, ?, ?, ?, NULL, ?, ?, ?, NULL, 'INR', NULL, ?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, ?)
          `,
        )
        .bind(
          financeUserId,
          associationId,
          financeTenant.id,
          userId,
          financeCode,
          displayName,
          organization.id,
          roleCode,
          financeItem.can_manage ? 999 : 0,
          null,
          grantedByUserId || null,
          grantedByUserId || null,
        )
        .run();
    }

    await this.db
      .prepare(
        `
        INSERT INTO finance_user_organization_access (
          id,
          tenant_id,
          finance_tenant_id,
          finance_user_id,
          organization_id,
          access_level,
          status,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, 'FULL', 'ACTIVE', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, ?)
        ON CONFLICT(tenant_id, finance_tenant_id, finance_user_id, organization_id)
        DO UPDATE SET
          access_level = 'FULL',
          status = 'ACTIVE',
          updated_at = CURRENT_TIMESTAMP,
          updated_by = excluded.updated_by
        `,
      )
      .bind(
        crypto.randomUUID(),
        associationId,
        financeTenant.id,
        financeUserId,
        organization.id,
        grantedByUserId || null,
        grantedByUserId || null,
      )
      .run();
  }

  private async deactivateFinanceUser(
    associationId: string,
    userId: string,
    updatedByUserId?: string,
  ) {
    const financeTenant = await this.findFinanceTenant(associationId);

    if (!financeTenant) return;

    await this.db
      .prepare(
        `
        UPDATE finance_users
        SET status = 'INACTIVE',
            updated_at = CURRENT_TIMESTAMP,
            updated_by = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND platform_user_id = ?
        `,
      )
      .bind(updatedByUserId || null, associationId, financeTenant.id, userId)
      .run();
  }

  private async ensureFinanceRole(
    tenantId: string,
    financeTenantId: string,
    roleCode: string,
    roleName: string,
    permissions: string[],
    actorUserId?: string,
  ) {
    await this.db
      .prepare(
        `
        INSERT INTO finance_roles (
          id,
          tenant_id,
          finance_tenant_id,
          role_code,
          role_name,
          description,
          is_system,
          status,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, 1, 'ACTIVE', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, ?)
        ON CONFLICT(tenant_id, finance_tenant_id, role_code)
        DO UPDATE SET
          role_name = excluded.role_name,
          description = excluded.description,
          status = 'ACTIVE',
          updated_at = CURRENT_TIMESTAMP,
          updated_by = excluded.updated_by
        `,
      )
      .bind(
        crypto.randomUUID(),
        tenantId,
        financeTenantId,
        roleCode,
        roleName,
        `${roleName} role provisioned from Access Matrix.`,
        actorUserId || null,
        actorUserId || null,
      )
      .run();

    for (const permission of permissions) {
      await this.db
        .prepare(
          `
          INSERT INTO finance_role_permissions (
            id,
            tenant_id,
            finance_tenant_id,
            role_code,
            permission_code,
            status,
            created_at,
            created_by,
            updated_at,
            updated_by
          )
          VALUES (?, ?, ?, ?, ?, 'ACTIVE', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP, ?)
          ON CONFLICT(tenant_id, finance_tenant_id, role_code, permission_code)
          DO UPDATE SET
            status = 'ACTIVE',
            updated_at = CURRENT_TIMESTAMP,
            updated_by = excluded.updated_by
          `,
        )
        .bind(
          crypto.randomUUID(),
          tenantId,
          financeTenantId,
          roleCode,
          permission,
          actorUserId || null,
          actorUserId || null,
        )
        .run();
    }
  }

  private async findFinanceTenant(associationId: string) {
    const direct = await this.db
      .prepare(
        `
        SELECT id, tenant_code AS tenantCode, status
        FROM finance_tenants
        WHERE tenant_code = ?
        LIMIT 1
        `,
      )
      .bind(associationId)
      .first<{ id: string; tenantCode: string; status: string }>();

    if (direct) return direct;

    return (
      (await this.db
        .prepare(
          `
          SELECT id, tenant_code AS tenantCode, status
          FROM finance_tenants
          WHERE tenant_code = 'DEFAULT'
          LIMIT 1
          `,
        )
        .first<{ id: string; tenantCode: string; status: string }>()) ?? null
    );
  }

  private async findDefaultFinanceOrganization(financeTenantId: string) {
    const row = await this.db
      .prepare(
        `
        SELECT id, organization_name AS organizationName
        FROM finance_organizations
        WHERE finance_tenant_id = ?
          AND status = 'ACTIVE'
        ORDER BY
          CASE
            WHEN organization_name LIKE '%Rowe%Pal%' THEN 0
            ELSE 1
          END,
          organization_name
        LIMIT 1
        `,
      )
      .bind(financeTenantId)
      .first<{ id: string; organizationName: string }>();

    return row ?? null;
  }

  private async findPlatformUser(userId: string) {
    const row = await this.db
      .prepare(
        `
        SELECT id, name, email
        FROM users
        WHERE id = ?
        LIMIT 1
        `,
      )
      .bind(userId)
      .first<{ id: string; name: string; email: string }>();

    return row ?? null;
  }

  private async nextFinanceCode(
    tenantId: string,
    financeTenantId: string,
  ): Promise<string> {
    const row = await this.db
      .prepare(
        `
        SELECT COUNT(*) AS count
        FROM finance_users
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
        `,
      )
      .bind(tenantId, financeTenantId)
      .first<{ count: number }>();

    const next = Number(row?.count || 0) + 1;

    return `FIN${String(next).padStart(6, "0")}`;
  }

  private async listUserModuleAccess(associationId: string, userId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM user_module_access
        WHERE association_id = ?
          AND user_id = ?
          AND is_active = 1
        ORDER BY module_key
        `,
      )
      .bind(associationId, userId)
      .all();

    return result.results || [];
  }

  private async listUserGovernanceAccess(
    associationId: string,
    userId: string,
  ) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM user_governance_access
        WHERE association_id = ?
          AND user_id = ?
          AND is_active = 1
        ORDER BY governance_domain
        `,
      )
      .bind(associationId, userId)
      .all();

    return result.results || [];
  }

  private async listUserAdminFunctionAccess(
    associationId: string,
    userId: string,
  ) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM user_admin_function_access
        WHERE association_id = ?
          AND user_id = ?
          AND is_active = 1
        ORDER BY function_key
        `,
      )
      .bind(associationId, userId)
      .all();

    return result.results || [];
  }
}