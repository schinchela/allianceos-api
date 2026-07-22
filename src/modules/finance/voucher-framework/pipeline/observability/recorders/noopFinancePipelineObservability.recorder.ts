import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

import type {
  FinancePipelineObservabilityRecorder,
  FinancePipelineObservabilitySnapshot,
} from "../entities";

export class NoopFinancePipelineObservabilityRecorder
  implements FinancePipelineObservabilityRecorder
{
  readonly name = "noop-finance-pipeline-observability-recorder";

  supports(): boolean {
    return false;
  }

  async record(
    _context: FinancePipelineExecutionContext,
    _execution: FinancePipelineExecution,
    _snapshot: FinancePipelineObservabilitySnapshot,
  ): Promise<void> {
    return;
  }
}