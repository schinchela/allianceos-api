export type DecisionCode =
  | "SUCCESS"
  | "VALIDATION_FAILED"
  | "BUSINESS_RULE_FAILED"
  | "NOT_FOUND"
  | "PERMISSION_DENIED"
  | "FINANCIAL_YEAR_CLOSED"
  | "FINANCIAL_YEAR_NOT_FOUND"
  | "ACCOUNT_NOT_FOUND"
  | "ACCOUNT_INACTIVE"
  | "ACCOUNT_IS_GROUP"
  | "DUPLICATE_BATCH"
  | "BATCH_ALREADY_POSTED"
  | "BATCH_ALREADY_VALIDATED"
  | "DEBIT_CREDIT_MISMATCH"
  | "INVALID_STATUS"
  | "UNKNOWN";

export interface Decision {
  allowed: boolean;
  code: DecisionCode;
  reason: string;
  explain: string;
  metadata?: Record<string, unknown>;
}

export const Decision = {
  allow(explain = "Operation completed successfully."): Decision {
    return {
      allowed: true,
      code: "SUCCESS",
      reason: "Success",
      explain,
    };
  },

  deny(
    code: DecisionCode,
    reason: string,
    explain: string,
    metadata?: Record<string, unknown>,
  ): Decision {
    return {
      allowed: false,
      code,
      reason,
      explain,
      metadata,
    };
  },
};