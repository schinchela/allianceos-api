import type {
  FinanceExecutionEngine,
  FinanceExecutionPlan,
  FinanceExecutionResult,
  FinanceExecutionType,
  FinanceExecutionContext,
} from "../entities";

export interface FinanceExecutionExecutor {
  readonly executionType: FinanceExecutionType;
  readonly engine: FinanceExecutionEngine;

  canExecute(plan: FinanceExecutionPlan): boolean;

  execute(params: {
    plan: FinanceExecutionPlan;
    context: FinanceExecutionContext;
  }): Promise<FinanceExecutionResult>;
}