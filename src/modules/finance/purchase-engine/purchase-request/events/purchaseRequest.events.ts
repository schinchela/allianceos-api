export type PurchaseRequestEventType =
  | "PURCHASE_REQUEST_CREATED"
  | "PURCHASE_REQUEST_UPDATED"
  | "PURCHASE_REQUEST_SUBMITTED"
  | "PURCHASE_REQUEST_RESUBMITTED"
  | "PURCHASE_REQUEST_RETURNED"
  | "PURCHASE_REQUEST_APPROVED"
  | "PURCHASE_REQUEST_REJECTED"
  | "PURCHASE_REQUEST_CANCELLED"
  | "PURCHASE_REQUEST_CONVERTED_TO_ORDER";

export interface PurchaseRequestEventPayload {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseRequestId: string;
  eventType: PurchaseRequestEventType;
  payload?: Record<string, unknown>;
  createdBy?: string | null;
}
