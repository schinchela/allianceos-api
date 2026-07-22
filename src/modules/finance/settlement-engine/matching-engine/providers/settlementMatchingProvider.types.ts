import type {
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

export interface SettlementMatchingProvider {
  readonly name: string;
  readonly strategy: string;

  supports(
    context: SettlementMatchingContext,
  ): boolean;

  match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult>;
}