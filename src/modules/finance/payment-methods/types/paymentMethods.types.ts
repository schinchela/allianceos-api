export type FinanceD1Database = D1Database;

export type PaymentMethodFamily =
  | "CASH"
  | "BANK_TRANSFER"
  | "CHEQUE"
  | "CARD"
  | "UPI"
  | "DIRECT_DEBIT"
  | "WALLET"
  | "CLEARING"
  | "OTHER";

export type PaymentMethodDirection =
  | "INBOUND"
  | "OUTBOUND"
  | "BOTH";

export type PaymentMethodStatus =
  | "ACTIVE"
  | "INACTIVE";

export type PaymentMethodTransactionType =
  | "RECEIPT"
  | "PAYMENT"
  | "ADVANCE_RECEIPT"
  | "ADVANCE_PAYMENT"
  | "REFUND"
  | "STATUTORY_SETTLEMENT"
  | "OTHER";
