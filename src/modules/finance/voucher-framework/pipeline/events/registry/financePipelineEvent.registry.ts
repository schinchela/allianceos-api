import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineEventPublisher,
} from "../entities";

export class FinancePipelineEventRegistry {
  private readonly publishers =
    new Map<string, FinancePipelineEventPublisher>();

  register(
    publisher: FinancePipelineEventPublisher,
  ): void {
    this.publishers.set(
      publisher.name,
      publisher,
    );
  }

  list(): FinancePipelineEventPublisher[] {
    return Array.from(
      this.publishers.values(),
    );
  }

  resolve(
    context: FinancePipelineExecutionContext,
  ): FinancePipelineEventPublisher[] {
    return this.list().filter((publisher) =>
      publisher.supports(context),
    );
  }
}

export const financePipelineEventRegistry =
  new FinancePipelineEventRegistry();