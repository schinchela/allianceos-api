export interface FinanceEvent<T = unknown> {
  id: string;
  type: string;
  occurredAt: string;
  tenantId: string;
  organizationId: string;
  userId: string | null;
  payload: T;
}