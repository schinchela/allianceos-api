import {
  D1FinancePipelineObservabilityRecorder,
  NoopFinancePipelineObservabilityRecorder,
} from "../recorders";

import {
  financePipelineObservabilityRegistry,
} from "./financePipelineObservability.registry";

let bootstrapped = false;

export function bootstrapFinancePipelineObservabilityRegistry(): void {
  if (bootstrapped) {
    return;
  }

  financePipelineObservabilityRegistry.register(
    new D1FinancePipelineObservabilityRecorder(),
  );

  financePipelineObservabilityRegistry.register(
    new NoopFinancePipelineObservabilityRecorder(),
  );

  bootstrapped = true;
}