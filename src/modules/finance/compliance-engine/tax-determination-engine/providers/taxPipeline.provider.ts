import type {
  TaxDeterminationContext,
} from "../entities";

export interface TaxPipelineProvider {
  readonly providerCode: string;

  readonly stageCode: string;

  execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext>;
}