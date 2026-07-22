import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineEvent,
  FinancePipelineEventPublisher,
} from "../entities";

export class NoopFinancePipelineEventPublisher
  implements FinancePipelineEventPublisher
{
  readonly name = "noop-finance-pipeline-event-publisher";

  supports(): boolean {
    return false;
  }

  async publish(
    _context: FinancePipelineExecutionContext,
    _execution: FinancePipelineExecution,
    _event: FinancePipelineEvent,
  ): Promise<void> {
    return;
  }
}