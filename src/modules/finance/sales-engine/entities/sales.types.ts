export type SalesFeatureCode =
  | "QUOTATION"
  | "SALES_ORDER"
  | "CUSTOMER_PO"
  | "DELIVERY"
  | "SERVICE_COMPLETION"
  | "SALES_INVOICE"
  | "PARTIAL_INVOICING"
  | "ADVANCES"
  | "SETTLEMENT"
  | "POSTING";

export type SalesQuotationStatus =
  | "DRAFT"
  | "SENT"
  | "COUNTERED"
  | "ACCEPTED"
  | "REJECTED"
  | "CONVERTED"
  | "CANCELLED";

export type SalesLineItemType =
  | "GOODS"
  | "SERVICE"
  | "CHARGE"
  | "DISCOUNT"
  | "OTHER";

export interface SalesQuotationLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  quotationId: string;
  lineNumber: number;
  itemType: SalesLineItemType;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
  createdAt: string;
  createdBy?: string | null;
}

export interface SalesQuotation {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  quotationNumber?: string | null;
  quotationDate: string;
  customerId: string;
  status: SalesQuotationStatus;
  validUntil?: string | null;
  totalAmount: number;
  referenceNumber?: string | null;
  narration?: string | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
  lines?: SalesQuotationLine[];
}

export interface CreateSalesQuotationLineInput {
  itemType: SalesLineItemType;
  description: string;
  quantity: number;
  rate: number;
}

export interface CreateSalesQuotationInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  quotationDate: string;
  customerId: string;
  validUntil?: string | null;
  referenceNumber?: string | null;
  narration?: string | null;
  createdBy?: string | null;
  lines: CreateSalesQuotationLineInput[];
}

export interface SalesFeatureSetting {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  featureCode: SalesFeatureCode;
  isEnabled: boolean;
  lifecycleConfig?: string | null;
  ruleConfig?: string | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
}

export interface SalesEvent {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  documentType: string;
  documentId: string;
  eventType: string;
  eventPayload?: string | null;
  createdAt: string;
  createdBy?: string | null;
}

export type SalesOrderStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "PARTIALLY_FULFILLED"
  | "FULFILLED"
  | "CANCELLED";

export type SalesOrderTransition =
  | "CONFIRM"
  | "MARK_PARTIALLY_FULFILLED"
  | "MARK_FULFILLED"
  | "CANCEL";

export interface SalesOrderLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesOrderId: string;
  lineNumber: number;
  itemType: SalesLineItemType;
  description: string;
  quantity: number;
  fulfilledQty: number;
  remainingQty: number;
  rate: number;
  amount: number;
  createdAt: string;
  createdBy?: string | null;
}

export interface SalesOrder {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  orderNumber?: string | null;
  orderDate: string;
  customerId: string;
  quotationId?: string | null;
  status: SalesOrderStatus;
  totalAmount: number;
  createdAt: string;
  createdBy?: string | null;
  lines?: SalesOrderLine[];
}

export type SalesDeliveryStatus =
  | "DRAFT"
  | "CONFIRMED"
  | "COMPLETED"
  | "CANCELLED";

export type SalesDeliveryTransition =
  | "CONFIRM"
  | "COMPLETE"
  | "CANCEL";

export interface SalesDeliveryLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  deliveryId: string;
  salesOrderLineId: string;
  lineNumber: number;
  itemType: SalesLineItemType;
  description: string;
  quantity: number;
  createdAt: string;
  createdBy?: string | null;
}

export interface SalesDelivery {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  deliveryNumber?: string | null;
  deliveryDate: string;
  salesOrderId: string;
  customerId: string;
  status: SalesDeliveryStatus;
  totalQuantity: number;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
  lines?: SalesDeliveryLine[];
}

export interface CreateSalesDeliveryLineInput {
  salesOrderLineId: string;
  quantity: number;
}

export interface CreateSalesDeliveryInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  salesOrderId: string;
  deliveryDate: string;
  createdBy?: string | null;
  lines: CreateSalesDeliveryLineInput[];
}
export type SalesInvoiceStatus =
  | "DRAFT"
  | "POSTED"
  | "REVERSED"
  | "CANCELLED";

export type SalesInvoiceBillingMode =
  | "DIRECT"
  | "SALES_ORDER"
  | "DELIVERY";

export interface SalesInvoiceLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  salesInvoiceId: string;
  lineNumber: number;
  itemType: SalesLineItemType;
  itemSourceId?: string | null;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
  taxProfileId?: string | null;
  hsnSacCode?: string | null;
  taxRate: number;
  taxAmount: number;
  grossAmount: number;
  purchaseOrderLineId?: string | null;
  revenueAccountId: string;
  taxAccountId?: string | null;
  outputCgstAccountId?: string | null;
  outputSgstAccountId?: string | null;
  outputIgstAccountId?: string | null;
  outputUtgstAccountId?: string | null;
  outputCessAccountId?: string | null;
  createdAt: string;
  createdBy?: string | null;
}

export interface SalesInvoice {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  invoiceNumber?: string | null;
  invoiceDate: string;
  customerId: string;
  billingMode: SalesInvoiceBillingMode;
  purchaseOrderId?: string | null;
  referenceNumber?: string | null;
  narration?: string | null;
  status: SalesInvoiceStatus;
  totalTaxAmount: number;
  totalAmount: number;
  netAmount: number;
  taxProfileSnapshot?: string | null;
  postingRequestId?: string | null;
  postedAt?: string | null;
  postedBy?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  reversedAt?: string | null;
  reversedBy?: string | null;
  reversalReason?: string | null;
  version?: number;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
  lines?: SalesInvoiceLine[];
}

export interface CreateSalesInvoiceLineInput {
  itemType: SalesLineItemType;
  itemSourceId?: string | null;
  description: string;
  quantity: number;
  rate: number;
  taxProfileId?: string | null;
  hsnSacCode?: string | null;
  classificationSystem?: "HSN" | "SAC";
  taxFacts?: Record<string, unknown>;
  taxRate?: number;
  purchaseOrderLineId?: string | null;
  revenueAccountId: string;
  taxAccountId?: string | null;
  outputCgstAccountId?: string | null;
  outputSgstAccountId?: string | null;
  outputIgstAccountId?: string | null;
  outputUtgstAccountId?: string | null;
  outputCessAccountId?: string | null;
}

export interface CreateSalesInvoiceInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  invoiceDate: string;
  customerId: string;
  billingMode: SalesInvoiceBillingMode;
  purchaseOrderId?: string | null;
  referenceNumber?: string | null;
  narration?: string | null;
  jurisdictionCode?: string;
  taxRegimeCode?: string;
  taxSupplyType?:
    | "INTRA_STATE"
    | "INTER_STATE"
    | "UNION_TERRITORY";
  taxProfileSnapshot?: string | null;
  createdBy?: string | null;
  lines: CreateSalesInvoiceLineInput[];
}


export interface UpdateSalesInvoiceInput extends CreateSalesInvoiceInput {
  salesInvoiceId: string;
  expectedVersion?: number;
  updatedBy?: string | null;
}
