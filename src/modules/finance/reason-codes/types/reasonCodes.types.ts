export type FinanceD1Database = D1Database;

export type ReasonCodeCategory =
  | "REVERSAL"
  | "CANCELLATION"
  | "WRITE_OFF"
  | "ADJUSTMENT"
  | "REFUND"
  | "PAYMENT_DIFFERENCE"
  | "DEBIT_NOTE"
  | "CREDIT_NOTE"
  | "SETTLEMENT_EXCEPTION"
  | "MANUAL_OVERRIDE"
  | "OTHER";

export type ReasonCodeTransactionType =
  | "JOURNAL"
  | "CONTRA"
  | "RECEIPT"
  | "PAYMENT"
  | "ADVANCE_RECEIPT"
  | "ADVANCE_PAYMENT"
  | "REFUND"
  | "SALES_INVOICE"
  | "PURCHASE_INVOICE"
  | "DEBIT_NOTE"
  | "CREDIT_NOTE"
  | "STATUTORY_SETTLEMENT"
  | "OTHER";

export type ReasonCodeStatus = "ACTIVE" | "INACTIVE";
