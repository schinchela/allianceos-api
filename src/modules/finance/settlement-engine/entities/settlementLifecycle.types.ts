export type SettlementLifecycleEventType =
  | "SETTLEMENT_COMPLETED"
  | "SETTLEMENT_ROLLED_BACK";

export interface RecordSettlementLifecycleEventInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;

  settlementId: string;
  eventType: SettlementLifecycleEventType;

  sourceEngine?: string | null;
  sourceDocumentType?: string | null;
  sourceDocumentId?: string | null;
  postingRequestId?: string | null;

  metadata?: Record<string, unknown>;
  userId?: string | null;
}