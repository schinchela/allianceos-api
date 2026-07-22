import type {
  FinancePipelineLifecycleContext,
  FinancePipelineLifecycleHandler,
} from "../../entities";

export class ExecutionLifecycleHandler
  implements FinancePipelineLifecycleHandler
{
  readonly name = "execution-lifecycle";

  supports(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): boolean {
    return (
      lifecycleContext.context.manifest.pipelines.execution ===
        "ENABLED" ||
      lifecycleContext.context.manifest.pipelines.execution ===
        "CONFIGURABLE"
    );
  }

  async handle(
    _lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    return;
  }
}