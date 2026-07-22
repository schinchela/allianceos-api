export interface TraceContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  userId: string | null;
  generatedAt: string;
}