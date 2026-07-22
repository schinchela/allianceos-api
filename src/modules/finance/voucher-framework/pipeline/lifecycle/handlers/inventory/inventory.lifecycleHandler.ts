import type {
  FinancePipelineLifecycleContext,
  FinancePipelineLifecycleHandler,
} from "../../entities";

export class InventoryLifecycleHandler
  implements FinancePipelineLifecycleHandler
{
  readonly name = "inventory-lifecycle";

  supports(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): boolean {
    return (
      lifecycleContext.context.manifest.pipelines.inventory ===
        "ENABLED" ||
      lifecycleContext.context.manifest.pipelines.inventory ===
        "CONFIGURABLE" ||
      lifecycleContext.context.manifest.pipelines.inventory ===
        "OPTIONAL"
    );
  }

  async handle(
    _lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    return;
  }
}