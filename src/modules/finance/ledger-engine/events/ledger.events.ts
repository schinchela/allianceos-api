export type LedgerEventName =
  | "LedgerEntryCreated"
  | "LedgerEntriesCreated"
  | "LedgerEntryReversed"
  | "LedgerPostingReversed"
  | "LedgerDailyBalanceUpdated";

export function serializeLedgerEventPayload(
  payload?: Record<string, unknown>,
): string | null {
  if (!payload) return null;
  return JSON.stringify(payload);
}