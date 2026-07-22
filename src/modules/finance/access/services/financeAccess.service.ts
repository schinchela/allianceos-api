import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import {
  FinanceAdminPermissions,
  FinancePermissions,
  FinanceRoles,
} from "../../shared/financePermissions";
import {
  FinanceAccessRepository,
  type FinanceOrganizationAccessRecord,
  type FinanceUserAccessRecord,
} from "../repository/financeAccess.repository";

type FinanceMeResult = {
  financeEnabled: boolean;
  financeTenantId: string | null;
  financeUser: FinanceUserAccessRecord | null;
  organizations: FinanceOrganizationAccessRecord[];
  permissions: string[];
};

export class FinanceAccessService extends BaseFinanceService {
  private readonly repository: FinanceAccessRepository;

  constructor(db: D1Database) {
    super();
    this.repository = new FinanceAccessRepository(db);
  }

  async getFinanceMe(params: {
    tenantCode: string;
    tenantId: string;
    platformUserId: string;
  }): Promise<FinanceMeResult> {
    const normalizedTenantCode = this.normalizeTenantCode(
      params.tenantCode || "DEFAULT",
    );

    const normalizedTenantId = this.normalizeTenantCode(
      params.tenantId || params.tenantCode || "DEFAULT",
    );

    const financeTenant = await this.repository.findFinanceTenantByCode(
      normalizedTenantCode,
    );

    if (!financeTenant || financeTenant.status !== "ACTIVE") {
      return {
        financeEnabled: false,
        financeTenantId: null,
        financeUser: null,
        organizations: [],
        permissions: [],
      };
    }

    const financeUser = await this.repository.findFinanceUser({
      tenantId: normalizedTenantId,
      financeTenantId: financeTenant.id,
      platformUserId: params.platformUserId,
    });

    if (!financeUser || financeUser.status !== "ACTIVE") {
      return {
        financeEnabled: true,
        financeTenantId: financeTenant.id,
        financeUser: null,
        organizations: [],
        permissions: [],
      };
    }

    const organizations = await this.repository.listOrganizationAccess({
      tenantId: normalizedTenantId,
      financeTenantId: financeTenant.id,
      financeUserId: financeUser.financeUserId,
    });

    const permissions =
      financeUser.financeRoleCode === FinanceRoles.FINANCE_ADMIN
        ? FinanceAdminPermissions
        : await this.repository.listRolePermissions({
            tenantId: normalizedTenantId,
            financeTenantId: financeTenant.id,
            roleCode: financeUser.financeRoleCode,
          });

    return {
      financeEnabled: true,
      financeTenantId: financeTenant.id,
      financeUser,
      organizations,
      permissions: permissions.includes(FinancePermissions.FINANCE_ACCESS)
        ? permissions
        : [FinancePermissions.FINANCE_ACCESS, ...permissions],
    };
  }
}