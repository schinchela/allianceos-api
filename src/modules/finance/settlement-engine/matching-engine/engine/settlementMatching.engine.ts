import type {
  SettlementMatchingContext,
  SettlementMatchResult,
} from "../entities";

import {
  bootstrapSettlementMatchingRegistry,
  settlementMatchingRegistry,
} from "../registry";

export class SettlementMatchingEngine {
  async match(
    context: SettlementMatchingContext,
  ): Promise<SettlementMatchResult> {
    if (
      !Number.isFinite(context.remainingAmount) ||
      context.remainingAmount <= 0
    ) {
      throw new Error(
        "remainingAmount must be greater than zero.",
      );
    }

    bootstrapSettlementMatchingRegistry();

    const provider =
      settlementMatchingRegistry.resolve(context);

    if (!provider) {
      throw new Error(
        `No settlement matching provider found for strategy '${context.strategy}'.`,
      );
    }

    return provider.match(context);
  }
}

export const settlementMatchingEngine =
  new SettlementMatchingEngine();