export type PurchaseOrderEventType =
  | "PURCHASE_ORDER_CREATED"
  | "PURCHASE_ORDER_APPROVED"
  | "PURCHASE_ORDER_PARTIALLY_RECEIVED"
  | "PURCHASE_ORDER_RECEIVED"
  | "PURCHASE_ORDER_CLOSED"
  | "PURCHASE_ORDER_CANCELLED";

export interface PurchaseOrderEventPayload {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseOrderId: string;
  eventType: PurchaseOrderEventType;
  payload?: Record<string, unknown>;
  createdBy?: string | null;
}