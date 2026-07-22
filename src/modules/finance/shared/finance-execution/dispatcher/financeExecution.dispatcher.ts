import type {
  FinanceExecutionContext,
  FinanceExecutionPlan,
  FinanceExecutionResult,
} from "../entities";
import type { FinanceExecutionExecutor } from "../executors";
import { createFinanceExecutionExecutorRegistry } from "../registry";

export class FinanceExecutionDispatcher {
  constructor(private readonly executors: FinanceExecutionExecutor[]) {}

  async execute(params: {
    plan: FinanceExecutionPlan;
    context: FinanceExecutionContext;
  }): Promise<FinanceExecutionResult> {
    const registry = createFinanceExecutionExecutorRegistry(this.executors);
    const executor = registry.get(params.plan);

    if (!executor) {
      return {
        success: false,
        executionType: params.plan.executionType,
        engine: params.plan.engine,
        action: params.plan.action,
        createdVoucherId: null,
        createdPostingRequestId: null,
        status: "FAILED",
        message: `No finance execution executor registered for ${params.plan.executionType}/${params.plan.engine}/${params.plan.action}.`,
        metadata: {
          ruleCode: params.plan.ruleCode,
          confidence: params.plan.confidence,
        },
      };
    }

    return executor.execute(params);
  }
}