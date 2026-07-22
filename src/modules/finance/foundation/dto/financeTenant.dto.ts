import type { FinanceTenantStatus, FinanceTenantType } from "../types/financeFoundation.types";

export interface BootstrapFinanceTenantDto {
  tenantType?: FinanceTenantType;
  displayName?: string | null;
  legalName?: string | null;
  sourceAssociationId?: string | null;
  status?: FinanceTenantStatus;
}

export interface UpdateFinanceTenantDto {
  displayName?: string;
  legalName?: string | null;
  status?: FinanceTenantStatus;
}