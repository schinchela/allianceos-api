export type PostingEventName =
  | "PostingRequestCreated"
  | "PostingLineAdded"
  | "PostingLineUpdated"
  | "PostingLineDeleted"
  | "PostingValidated"
  | "PostingFailed"
  | "PostingPosted"
  | "PostingReversed"
  | "PostingDeleted";

export function serializePostingEventPayload(
  payload?: Record<string, unknown>,
): string | null {
  if (!payload) return null;
  return JSON.stringify(payload);
}