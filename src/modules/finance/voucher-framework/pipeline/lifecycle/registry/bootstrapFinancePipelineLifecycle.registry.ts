import {
  DirectTaxLifecycleHandler,
  ExecutionLifecycleHandler,
  InventoryLifecycleHandler,
  NotificationLifecycleHandler,
  SettlementLifecycleHandler,
  WorkflowLifecycleHandler,
} from "../handlers";

import {
  financePipelineLifecycleRegistry,
} from "./financePipelineLifecycle.registry";

let bootstrapped = false;

export function bootstrapFinancePipelineLifecycleRegistry(): void {
  if (bootstrapped) {
    return;
  }

  financePipelineLifecycleRegistry.register(
    new DirectTaxLifecycleHandler(),
  );

  financePipelineLifecycleRegistry.register(
    new SettlementLifecycleHandler(),
  );

  financePipelineLifecycleRegistry.register(
    new ExecutionLifecycleHandler(),
  );

  financePipelineLifecycleRegistry.register(
    new InventoryLifecycleHandler(),
  );

  financePipelineLifecycleRegistry.register(
    new WorkflowLifecycleHandler(),
  );

  financePipelineLifecycleRegistry.register(
    new NotificationLifecycleHandler(),
  );

  bootstrapped = true;
}