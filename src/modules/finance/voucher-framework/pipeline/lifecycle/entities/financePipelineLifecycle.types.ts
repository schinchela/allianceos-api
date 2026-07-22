import type {
  FinancePipelineExecution,
} from "../../../entities";

import type {
  FinancePipelineExecutionContext,
} from "../../entities";

export type FinancePipelineLifecyclePhase =
  | "BEFORE"
  | "AFTER"
  | "FAILURE"
  | "RETRY"
  | "ROLLBACK"
  | "CANCELLED";

export type FinancePipelineExecutionStage =
  | "VALIDATION"
  | "DECISION"
  | "OBLIGATION"
  | "SETTLEMENT"
  | "EXECUTION"
  | "DIRECT_TAX"
  | "INDIRECT_TAX"
  | "POSTING"
  | "LEDGER"
  | "REPORTING"
  | "PIPELINE";

export interface FinancePipelineLifecycleContext {
  phase: FinancePipelineLifecyclePhase;
  stage: FinancePipelineExecutionStage;
  context: FinancePipelineExecutionContext;
  execution: FinancePipelineExecution;
  metadata?: Record<string, unknown>;
}

export interface FinancePipelineLifecycleHandler {
  readonly name: string;

  supports(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): boolean;

  handle(
    lifecycleContext: FinancePipelineLifecycleContext,
  ): Promise<void>;
}