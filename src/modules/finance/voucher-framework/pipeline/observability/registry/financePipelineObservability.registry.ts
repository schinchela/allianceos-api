import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineObservabilityRecorder,
} from "../entities";

export class FinancePipelineObservabilityRegistry {
  private readonly recorders =
    new Map<string, FinancePipelineObservabilityRecorder>();

  register(
    recorder: FinancePipelineObservabilityRecorder,
  ): void {
    this.recorders.set(recorder.name, recorder);
  }

  list(): FinancePipelineObservabilityRecorder[] {
    return Array.from(this.recorders.values());
  }

  resolve(
    context: FinancePipelineExecutionContext,
  ): FinancePipelineObservabilityRecorder[] {
    return this.list().filter((recorder) =>
      recorder.supports(context),
    );
  }
}

export const financePipelineObservabilityRegistry =
  new FinancePipelineObservabilityRegistry();