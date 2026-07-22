export interface BusinessContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  userId: string | null;
  timestamp: string;
}