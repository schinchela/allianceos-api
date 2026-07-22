export type PurchaseOrderStatus =
  | "DRAFT"
  | "APPROVED"
  | "PARTIALLY_RECEIVED"
  | "RECEIVED"
  | "CLOSED"
  | "CANCELLED";

export type PurchaseOrderTransition =
  | "APPROVE"
  | "MARK_PARTIALLY_RECEIVED"
  | "MARK_RECEIVED"
  | "CLOSE"
  | "CANCEL";

export type PurchaseOrderLineItemType =
  | "GOODS"
  | "SERVICE"
  | "ASSET"
  | "EXPENSE";

export type PurchaseMode =
  | "DIRECT"
  | "REQUISITION"
  | "RFQ"
  | "CONTRACT";

export interface PurchaseOrderLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseOrderId: string;
  sourcePurchaseRequestLineId?: string | null;
  lineNumber: number;
  itemType: PurchaseOrderLineItemType;
  description: string;
  quantity: number;
  receivedQty: number;
  remainingQty: number;
  rate: number;
  amount: number;
  createdAt: string;
  createdBy?: string | null;
}

export interface PurchaseOrder {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  purchaseOrderNumber?: string | null;
  purchaseOrderDate: string;
  vendorId: string;
  sourcePurchaseRequestId?: string | null;
  status: PurchaseOrderStatus;
  totalAmount: number;
  createdAt: string;
  createdBy?: string | null;
  lines?: PurchaseOrderLine[];
}

export interface CreatePurchaseOrderLineInput {
  itemType: PurchaseOrderLineItemType;
  description: string;
  quantity: number;
  rate: number;
}

export interface CreatePurchaseOrderInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  purchaseOrderDate: string;
  vendorId: string;
  createdBy?: string | null;
  lines: CreatePurchaseOrderLineInput[];
}

export type GoodsReceiptStatus =
  | "DRAFT"
  | "POSTED"
  | "CANCELLED";

export type GoodsReceiptTransition =
  | "POST"
  | "CANCEL";

export interface GoodsReceiptLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  grnId: string;
  purchaseOrderLineId: string;
  quantityReceived: number;
  createdAt: string;
}

export interface GoodsReceipt {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  grnNumber?: string | null;
  grnDate: string;
  purchaseOrderId: string;
  vendorId: string;
  status: GoodsReceiptStatus;
  createdAt: string;
  createdBy?: string | null;
  lines?: GoodsReceiptLine[];
}

export interface CreateGoodsReceiptLineInput {
  purchaseOrderLineId: string;
  quantityReceived: number;
}

export interface CreateGoodsReceiptInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  grnDate: string;
  purchaseOrderId: string;
  createdBy?: string | null;
  lines: CreateGoodsReceiptLineInput[];
}