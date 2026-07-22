export const ExecutionEvents = {
  COMPLETED: "ExecutionCompleted",
  FAILED: "ExecutionFailed",
  INSTRUCTION_EXECUTED: "InstructionExecuted",
  INSTRUCTION_SKIPPED: "InstructionSkipped",
} as const;

export type ExecutionEventName =
  (typeof ExecutionEvents)[keyof typeof ExecutionEvents];