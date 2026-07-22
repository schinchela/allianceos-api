export type FinancePaymentType =
  | "PAYMENT_VOUCHER"
  | "PURCHASE_PAYMENT";

export type FinancePaymentApprovalStatus =
  | "NOT_REQUIRED"
  | "PENDING"
  | "IN_PROGRESS"
  | "APPROVED"
  | "REJECTED";

export interface FinancePaymentApprovalConfig {
  id: string;
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  enabled: boolean;
  thresholdAmount: number;
  currencyCode: string;
  applicablePaymentTypes: FinancePaymentType[];
  approvalPolicyCode: string | null;
  effectiveFrom: string | null;
  status: string;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  version: number;
}

export interface UpdateFinancePaymentApprovalConfigInput {
  organizationId: string;
  enabled: boolean;
  thresholdAmount: number;
  currencyCode: string;
  applicablePaymentTypes: FinancePaymentType[];
  approvalPolicyCode?: string | null;
  effectiveFrom?: string | null;
  version?: number | null;
}

export interface FinancePaymentApprovalDecision {
  required: boolean;
  status: FinancePaymentApprovalStatus;
  approvalRequestId: string | null;
  thresholdAmount: number | null;
  amount: number;
  currencyCode: string;
  message: string;
}
