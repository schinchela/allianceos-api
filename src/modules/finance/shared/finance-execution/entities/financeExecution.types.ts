export type FinanceExecutionType =
  | "VOUCHER"
  | "WORKFLOW"
  | "SETTLEMENT"
  | "NOTIFICATION"
  | "BACKGROUND_JOB";

export type FinanceExecutionEngine =
  | "JOURNAL"
  | "PAYMENT"
  | "RECEIPT"
  | "CONTRA"
  | "PURCHASE_PAYMENT"
  | "SALES_RECEIPT"
  | "GST_PAYMENT"
  | "DIRECT_TAX_PAYMENT"
  | "PAYROLL"
  | "FIXED_ASSET"
  | "APPROVAL_WORKFLOW"
  | "STATUTORY_SETTLEMENT";

export type FinanceExecutionAction =
  | "CREATE"
  | "POST"
  | "APPROVE"
  | "REVERSE"
  | "SETTLE"
  | "RECONCILE";

export interface FinanceExecutionPlan {
  executionType: FinanceExecutionType;
  engine: FinanceExecutionEngine;
  action: FinanceExecutionAction;
  payload: Record<string, unknown>;
  autoApprove: boolean;
  autoPost: boolean;
  autoReconcile: boolean;
  confidence: number;
  ruleCode: string;
  reason: string;
  metadata?: Record<string, unknown> | null;
}

export interface FinanceExecutionContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  userId?: string | null;
}

export interface FinanceExecutionResult {
  success: boolean;
  executionType: FinanceExecutionType;
  engine: FinanceExecutionEngine;
  action: FinanceExecutionAction;
  createdVoucherId: string | null;
  createdPostingRequestId: string | null;
  status: "EXECUTED" | "FAILED" | "SKIPPED";
  message: string | null;
  metadata?: Record<string, unknown> | null;
}