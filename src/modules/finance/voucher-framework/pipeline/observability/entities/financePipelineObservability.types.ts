import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

export interface FinancePipelineTimingEntry {
  pipelineName: string;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  success: boolean;
  executed: boolean;
  message?: string;
}

export interface FinancePipelineObservabilitySnapshot {
  eventCode: string;
  voucherCode?: string | null;
  sourceModule?: string | null;
  sourceDocumentId?: string | null;
  sourceDocumentNumber?: string | null;
  success: boolean;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  timings: FinancePipelineTimingEntry[];
  failedPipelines: string[];
  skippedPipelines: string[];
  metadata?: Record<string, unknown>;
}

export interface FinancePipelineObservabilityRecorder {
  readonly name: string;

  supports(
    context: FinancePipelineExecutionContext,
  ): boolean;

  record(
    context: FinancePipelineExecutionContext,
    execution: FinancePipelineExecution,
    snapshot: FinancePipelineObservabilitySnapshot,
  ): Promise<void>;
}