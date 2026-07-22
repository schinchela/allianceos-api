import {
  NoopFinancePipelineEventPublisher,
} from "../publishers";

import {
  financePipelineEventRegistry,
} from "./financePipelineEvent.registry";

let bootstrapped = false;

export function bootstrapFinancePipelineEventRegistry(): void {
  if (bootstrapped) {
    return;
  }

  financePipelineEventRegistry.register(
    new NoopFinancePipelineEventPublisher(),
  );

  bootstrapped = true;
}