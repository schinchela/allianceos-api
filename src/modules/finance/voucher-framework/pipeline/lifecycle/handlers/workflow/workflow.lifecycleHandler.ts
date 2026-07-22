import type {
  FinancePipelineLifecycleContext,
  FinancePipelineLifecycleHandler,
} from "../../entities";

export class WorkflowLifecycleHandler
  implements FinancePipelineLifecycleHandler
{
  readonly name = "workflow-lifecycle";

  supports(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): boolean {
    return (
      lifecycleContext.stage === "PIPELINE" &&
      (
        lifecycleContext.phase === "AFTER" ||
        lifecycleContext.phase === "FAILURE"
      )
    );
  }

  async handle(
    _lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void> {
    return;
  }
}