import type { BusinessContext } from "./BusinessContext";
import type { EngineResult } from "./EngineResult";

export interface EngineExecutor<TCommand, TResult> {
  execute(
    context: BusinessContext,
    command: TCommand,
  ): Promise<EngineResult<TResult>>;
}