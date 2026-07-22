export type OpeningBalanceEventName =
  | "OpeningBalanceCreated"
  | "OpeningBalanceUpdated"
  | "OpeningBalanceLineAdded"
  | "OpeningBalanceLineUpdated"
  | "OpeningBalanceLineDeleted"
  | "OpeningBalanceValidated"
  | "OpeningBalancePosted"
  | "OpeningBalanceCancelled"
  | "OpeningBalanceImported";

export interface OpeningBalanceDomainEvent {
  eventName: OpeningBalanceEventName;
  batchId: string;
  payload?: Record<string, unknown>;
  occurredBy: string | null;
}

export function serializeOpeningBalanceEventPayload(
  payload?: Record<string, unknown>,
): string | null {
  if (!payload) return null;
  return JSON.stringify(payload);
}