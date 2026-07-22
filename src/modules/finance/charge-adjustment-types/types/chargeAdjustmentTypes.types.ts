export type FinanceD1Database = D1Database;

export type ChargeAdjustmentEffect = "ADDITION" | "DEDUCTION";

export type ChargeAdjustmentLevel = "HEADER" | "LINE" | "BOTH";

export type ChargeAdjustmentCalculationBasis =
  | "PERCENTAGE"
  | "FIXED_AMOUNT"
  | "FORMULA";

export type ChargeAdjustmentTaxSequence =
  | "BEFORE_TAX"
  | "AFTER_TAX"
  | "NON_TAXABLE";

export type ChargeAdjustmentPostingOrientation =
  | "DEBIT"
  | "CREDIT"
  | "CONTEXTUAL";

export type ChargeAdjustmentTransactionType =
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

export type ChargeAdjustmentStatus = "ACTIVE" | "INACTIVE";
