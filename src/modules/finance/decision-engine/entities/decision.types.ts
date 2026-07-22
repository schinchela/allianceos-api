export type DecisionAction =
  | "RAISE_OBLIGATION"
  | "ADJUST_OBLIGATION"
  | "CREATE_SETTLEMENT"
  | "CREATE_POSTING"
  | "CALCULATE_TAX"
  | "REQUEST_APPROVAL"
  | "CREATE_TIMELINE"
  | "SEND_NOTIFICATION"
  | "NO_ACTION";

export type DecisionStatus =
  | "PENDING"
  | "EXECUTED"
  | "FAILED"
  | "SKIPPED";

export type DecisionEventType =
  | "SALES_INVOICE_POSTED"
  | "SALES_QUOTATION_CREATED"
  | "PURCHASE_INVOICE_POSTED"
  | "RECEIPT_VOUCHER_POSTED"
  | "PAYMENT_VOUCHER_POSTED"
  | "CONTRA_VOUCHER_POSTED"
  | "PURCHASE_PAYMENT_POSTED"
  | "SETTLE_PAYABLE"
  | "POST_PURCHASE_PAYMENT"
  | "DEBIT_NOTE_POSTED"
  | "CREDIT_NOTE_POSTED"
  | "JOURNAL_VOUCHER_POSTED"
  | "OPENING_BALANCE_POSTED"
  | "CUSTOM";

export interface DecisionInstruction {
  id: string;

  action: DecisionAction;

  status: DecisionStatus;

  targetEngine: string;

  /**
   * true  -> execution MUST happen
   * false -> execute only if engine/service exists
   */
  mandatory: boolean;

  reason: string;

  payload: Record<string, unknown>;
}

export interface DecisionPlan {
  mandatoryInstructions: DecisionInstruction[];

  optionalInstructions: DecisionInstruction[];

  warnings: string[];

  metadata: Record<string, unknown>;
}

export interface BusinessDecisionInput {
  organizationId: string;

  financialYearId: string;

  eventType: DecisionEventType;

  sourceEngine: string;

  sourceDocumentType: string;

  sourceDocumentId: string;

  partyId?: string;

  accountId?: string;

  documentDate: string;

  dueDate?: string;

  grossAmount?: number;

  taxAmount?: number;

  netAmount?: number;

  postingRequestId?: string;

  metadata?: Record<string, unknown>;
}

export interface BusinessDecisionResult {
  eventType: DecisionEventType;

  sourceEngine: string;

  sourceDocumentType: string;

  sourceDocumentId: string;

  plan: DecisionPlan;
}