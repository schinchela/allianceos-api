import type {
  StatutorySettlementGenerationContext,
  StatutorySettlementInstruction,
} from "./statutorySettlementProvider.types";

export interface StatutorySettlementProvider {
  readonly providerCode: string;

  readonly countryCode: string;

  readonly adapterCode: string;

  supports(
    context: StatutorySettlementGenerationContext,
  ): boolean;

  generate(
    context: StatutorySettlementGenerationContext,
  ): Promise<StatutorySettlementInstruction>;
}