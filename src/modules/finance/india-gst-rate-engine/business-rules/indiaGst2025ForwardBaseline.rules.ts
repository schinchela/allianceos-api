export const INDIA_GST_2025_FORWARD_BASELINE_DATE =
  "2025-09-22";

export type IndiaGstBaselineMissReason =
  | "HISTORICAL_RATE_NOT_LOADED"
  | "NOT_CONFIGURED";

export interface IndiaGstBaselineMiss {
  reason: IndiaGstBaselineMissReason;
  warning: string;
  explanation: string;
}

export function resolveIndiaGst2025ForwardMiss(
  effectiveOn: string,
): IndiaGstBaselineMiss {
  if (
    effectiveOn <
    INDIA_GST_2025_FORWARD_BASELINE_DATE
  ) {
    return {
      reason:
        "HISTORICAL_RATE_NOT_LOADED",
      warning:
        "The active statutory dataset is a 2025-forward baseline. Historical GST rates have not been loaded.",
      explanation:
        "No rate was selected because the transaction date precedes 22 September 2025.",
    };
  }

  return {
    reason:
      "NOT_CONFIGURED",
    warning:
      "No 2025-forward statutory rule has been configured for this classification and fact pattern.",
    explanation:
      "The supplied 2025 notifications do not establish a determinable rate for this request.",
  };
}
