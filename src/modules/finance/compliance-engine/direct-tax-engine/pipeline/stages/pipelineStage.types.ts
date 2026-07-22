/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Pipeline
 *
 * File:
 * pipelineStage.types.ts
 *
 * Package:
 * DTX-048A
 */

import type {
  DirectTaxProviderContext,
} from "../../entities";

export interface DirectTaxPipelineStage<
  TInput,
  TOutput,
> {
  readonly stageName: string;

  execute(
    input: TInput,
    context: DirectTaxProviderContext,
  ): Promise<TOutput>;
}