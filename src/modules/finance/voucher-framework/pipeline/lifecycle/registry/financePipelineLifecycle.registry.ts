import type {
  FinancePipelineLifecycleContext,
  FinancePipelineLifecycleHandler,
} from "../entities";

export class FinancePipelineLifecycleRegistry {
  private readonly handlers =
    new Map<string, FinancePipelineLifecycleHandler>();

  register(
    handler: FinancePipelineLifecycleHandler,
  ): void {
    this.handlers.set(handler.name, handler);
  }

  list(): FinancePipelineLifecycleHandler[] {
    return Array.from(this.handlers.values());
  }

  resolve(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): FinancePipelineLifecycleHandler[] {
    return this.list().filter((handler) =>
      handler.supports(lifecycleContext),
    );
  }
}

export const financePipelineLifecycleRegistry =
  new FinancePipelineLifecycleRegistry();