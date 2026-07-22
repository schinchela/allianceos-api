/**
 * AllianceOS Finance
 *
 * Package:
 * DTX-046D
 */

import type {
  FinancePipelineExecutionResult,
  FinancePipelineName,
} from "../pipeline";

export interface FinancePipelineExecution {
  success: boolean;

  executionMode?: "PREVIEW" | "EXECUTE";
  correlationId?: string;
  idempotencyKey?: string;

  results: FinancePipelineExecutionResult[];

  pipelineResults: Partial<
    Record<
      FinancePipelineName,
      FinancePipelineExecutionResult
    >
  >;

  directTaxDetermination?: unknown;

  directTaxPipelineResult?: unknown;

  directTaxCertificates?: unknown[];

  directTaxWithholding?: unknown[];

  directTaxCollection?: unknown[];

  directTaxChallans?: unknown[];

  directTaxReturns?: unknown[];
}