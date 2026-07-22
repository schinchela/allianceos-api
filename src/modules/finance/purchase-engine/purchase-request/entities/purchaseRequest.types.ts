export type PurchaseRequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "RETURNED"
  | "APPROVED"
  | "REJECTED"
  | "CONVERTED_TO_ORDER"
  | "CANCELLED";

export type PurchaseRequestTransition =
  | "SUBMIT"
  | "RESUBMIT"
  | "APPROVE"
  | "RETURN"
  | "REJECT"
  | "CANCEL";

export type PurchaseRequestPriority =
  | "LOW"
  | "NORMAL"
  | "HIGH"
  | "URGENT";

export type PurchaseRequestLineItemType =
  | "GOODS"
  | "SERVICE"
  | "ASSET"
  | "EXPENSE";

export interface PurchaseRequestLine {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseRequestId: string;
  lineNumber: number;
  itemType: PurchaseRequestLineItemType;
  description: string;
  quantity: number;
  orderedQty: number;
  remainingQty: number;
  estimatedRate: number;
  estimatedAmount: number;
  requiredByDate?: string | null;
  preferredVendorId?: string | null;
  notes?: string | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
}

export interface PurchaseRequestHistoryEntry {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseRequestId: string;
  fromStatus?: PurchaseRequestStatus | null;
  toStatus: PurchaseRequestStatus;
  action: string;
  remarks?: string | null;
  payload?: Record<string, unknown> | null;
  createdAt: string;
  createdBy?: string | null;
}

export interface PurchaseRequest {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  requestNumber?: string | null;
  requestDate: string;
  requiredByDate?: string | null;
  requesterId?: string | null;
  departmentId?: string | null;
  priority: PurchaseRequestPriority;
  purpose?: string | null;
  preferredVendorId?: string | null;
  status: PurchaseRequestStatus;
  totalEstimatedAmount: number;
  convertedPurchaseOrderId?: string | null;
  submittedAt?: string | null;
  submittedBy?: string | null;
  approvedAt?: string | null;
  approvedBy?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | null;
  rejectionReason?: string | null;
  returnedAt?: string | null;
  returnedBy?: string | null;
  returnReason?: string | null;
  cancelledAt?: string | null;
  cancelledBy?: string | null;
  cancellationReason?: string | null;
  convertedAt?: string | null;
  convertedBy?: string | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
  lines?: PurchaseRequestLine[];
  history?: PurchaseRequestHistoryEntry[];
}

export interface CreatePurchaseRequestLineInput {
  itemType: PurchaseRequestLineItemType;
  description: string;
  quantity: number;
  estimatedRate: number;
  requiredByDate?: string | null;
  preferredVendorId?: string | null;
  notes?: string | null;
}

export interface CreatePurchaseRequestInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId: string;
  requestDate: string;
  requiredByDate?: string | null;
  requesterId?: string | null;
  departmentId?: string | null;
  priority?: PurchaseRequestPriority;
  purpose?: string | null;
  preferredVendorId?: string | null;
  createdBy?: string | null;
  lines: CreatePurchaseRequestLineInput[];
}

export interface UpdatePurchaseRequestInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseRequestId: string;
  requestDate: string;
  requiredByDate?: string | null;
  requesterId?: string | null;
  departmentId?: string | null;
  priority: PurchaseRequestPriority;
  purpose?: string | null;
  preferredVendorId?: string | null;
  updatedBy?: string | null;
  lines: CreatePurchaseRequestLineInput[];
}

export interface TransitionPurchaseRequestInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseRequestId: string;
  action: PurchaseRequestTransition;
  remarks?: string | null;
  actedBy?: string | null;
}

export interface ConvertPurchaseRequestInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  purchaseRequestId: string;
  vendorId?: string | null;
  purchaseOrderDate: string;
  convertedBy?: string | null;
}

export interface PurchaseRequestConversionResult {
  purchaseRequest: PurchaseRequest;
  purchaseOrderId: string;
}
