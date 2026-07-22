export type SalesDocumentType =
  | "QUOTATION"
  | "SALES_ORDER"
  | "DELIVERY"
  | "SERVICE_COMPLETION"
  | "SALES_INVOICE";

export type SalesEventType =
  | "SALES_QUOTATION_CREATED"
  | "SALES_QUOTATION_SENT"
  | "SALES_QUOTATION_ACCEPTED"
  | "SALES_QUOTATION_REJECTED"
  | "SALES_QUOTATION_CANCELLED"
  | "SALES_QUOTATION_CONVERTED";

export interface SalesEngineEventPayload {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  documentType: SalesDocumentType;
  documentId: string;
  eventType: SalesEventType;
  payload?: Record<string, unknown>;
  createdBy?: string | null;
}