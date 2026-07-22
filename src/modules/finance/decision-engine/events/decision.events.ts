export const DecisionEvents = {
  COMPLETED: "DecisionCompleted",
  FAILED: "DecisionFailed",
  SKIPPED: "DecisionSkipped",
} as const;

export type DecisionEventName =
  (typeof DecisionEvents)[keyof typeof DecisionEvents];