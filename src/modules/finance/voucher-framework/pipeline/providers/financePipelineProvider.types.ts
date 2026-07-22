/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financePipelineProvider.types.ts
 *
 * Package:
 * FIN-VCH-001A
 */

import type {
  FinancePipelineExecutionContext,
  FinancePipelineExecutionResult,
  FinancePipelineName,
} from "../entities";

export interface FinancePipelineProvider {
  readonly pipelineName: FinancePipelineName;

  supports(
    context: FinancePipelineExecutionContext,
  ): boolean;

  execute(
    context: FinancePipelineExecutionContext,
  ): Promise<FinancePipelineExecutionResult>;
}