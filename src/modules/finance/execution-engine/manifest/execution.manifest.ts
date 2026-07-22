export const executionManifest = {
  engine: "execution-engine",
  name: "Execution Engine",
  version: "1.0.0",
  module: "kernel",
  description:
    "AllianceOS kernel dispatcher that executes mandatory and optional instructions from a Decision Plan.",

  dependencies: [
    "decision-engine",
    "settlement-engine",
    "obligation-engine",
  ],

  publishesEvents: [
    "ExecutionCompleted",
    "ExecutionFailed",
    "InstructionExecuted",
    "InstructionSkipped",
  ],

  consumesEvents: ["DecisionCompleted"],

  commands: ["ExecuteDecisionPlan"],

  queries: [],

  permissions: ["EXECUTION_EXECUTE"],

  adapterPoints: [
    "customer-extension",
    "admin-center",
  ],
} as const;