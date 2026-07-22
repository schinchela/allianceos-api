export const ObligationEvents = {
  RAISED: "ObligationRaised",
  ADJUSTED: "ObligationAdjusted",
  CLOSED: "ObligationClosed",
  REOPENED: "ObligationReopened",
  CANCELLED: "ObligationCancelled",
} as const;

export type ObligationEventName =
  (typeof ObligationEvents)[keyof typeof ObligationEvents];