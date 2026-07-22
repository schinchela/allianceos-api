export type FinanceD1Database = D1Database;
export type SettlementToleranceDirection = "UNDERPAYMENT" | "OVERPAYMENT" | "BOTH";
export type SettlementToleranceThresholdBasis = "ABSOLUTE" | "PERCENTAGE" | "BOTH";
export type SettlementTolerancePartyApplicability = "CUSTOMER" | "SUPPLIER" | "BOTH";
export type SettlementToleranceStatus = "ACTIVE" | "INACTIVE";
export type SettlementToleranceTransactionType =
  | "RECEIPT" | "PAYMENT" | "ADVANCE_RECEIPT" | "ADVANCE_PAYMENT"
  | "REFUND" | "SALES_INVOICE" | "PURCHASE_INVOICE"
  | "DEBIT_NOTE" | "CREDIT_NOTE" | "OTHER";
