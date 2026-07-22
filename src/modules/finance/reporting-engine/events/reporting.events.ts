export type ReportingEventName =
  | "FinanceReportGenerated"
  | "TrialBalanceViewed"
  | "DayBookViewed"
  | "GeneralLedgerViewed"
  | "AccountLedgerViewed";

export function serializeReportingEventPayload(
  payload?: Record<string, unknown>,
): string | null {
  if (!payload) return null;
  return JSON.stringify(payload);
}