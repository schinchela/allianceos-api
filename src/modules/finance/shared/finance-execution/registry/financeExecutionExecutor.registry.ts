import type {
  FinanceExecutionPlan,
  FinanceExecutionType,
  FinanceExecutionEngine,
} from "../entities";
import type { FinanceExecutionExecutor } from "../executors";

function key(params: {
  executionType: FinanceExecutionType;
  engine: FinanceExecutionEngine;
}): string {
  return `${params.executionType}:${params.engine}`;
}

export class FinanceExecutionExecutorRegistry {
  private readonly executors = new Map<string, FinanceExecutionExecutor>();

  register(executor: FinanceExecutionExecutor): void {
    const registryKey = key({
      executionType: executor.executionType,
      engine: executor.engine,
    });

    if (this.executors.has(registryKey)) {
      throw new Error(
        `Finance execution executor already registered: ${registryKey}`,
      );
    }

    this.executors.set(registryKey, executor);
  }

  get(plan: FinanceExecutionPlan): FinanceExecutionExecutor | null {
    const executor =
      this.executors.get(
        key({
          executionType: plan.executionType,
          engine: plan.engine,
        }),
      ) ?? null;

    if (!executor) {
      return null;
    }

    if (!executor.canExecute(plan)) {
      return null;
    }

    return executor;
  }

  list(): FinanceExecutionExecutor[] {
    return Array.from(this.executors.values());
  }
}

export function createFinanceExecutionExecutorRegistry(
  executors: FinanceExecutionExecutor[],
): FinanceExecutionExecutorRegistry {
  const registry = new FinanceExecutionExecutorRegistry();

  for (const executor of executors) {
    registry.register(executor);
  }

  return registry;
}