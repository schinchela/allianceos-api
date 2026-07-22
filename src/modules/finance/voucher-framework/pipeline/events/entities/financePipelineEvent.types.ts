import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

export type FinancePipelineEventType =
  | "PIPELINE_SUCCEEDED"
  | "PIPELINE_FAILED";

export interface FinancePipelineEvent {
  eventType: FinancePipelineEventType;
  eventCode: string;
  voucherCode?: string | null;
  sourceModule?: string | null;
  sourceDocumentId?: string | null;
  sourceDocumentNumber?: string | null;
  sourceDocumentDate?: string | null;
  success: boolean;
  metadata?: Record<string, unknown>;
}

export interface FinancePipelineEventPublisher {
  readonly name: string;

  supports(
    context: FinancePipelineExecutionContext,
  ): boolean;

  publish(
    context: FinancePipelineExecutionContext,
    execution: FinancePipelineExecution,
    event: FinancePipelineEvent,
  ): Promise<void>;
}