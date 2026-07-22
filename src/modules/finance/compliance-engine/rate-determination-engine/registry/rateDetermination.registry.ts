import type {
  ComplianceCalculationInput,
} from "../../entities";

import {
  IndiaGstRateDeterminationProvider,
  type RateDeterminationProvider,
} from "../providers";

export class RateDeterminationRegistry {
  private readonly providers = new Map<string, RateDeterminationProvider>();

  register(provider: RateDeterminationProvider): void {
    this.providers.set(provider.info.providerCode, provider);
  }

  list(): RateDeterminationProvider[] {
    return [...this.providers.values()];
  }

  resolve(
    input: ComplianceCalculationInput,
  ): RateDeterminationProvider {
    const candidates = [...this.providers.values()]
      .filter((provider) => {
        if (!provider.info.enabled) return false;
        if (provider.info.effectiveFrom > input.context.transactionDate) return false;
        if (
          provider.info.effectiveTo &&
          provider.info.effectiveTo < input.context.transactionDate
        ) {
          return false;
        }

        return provider.supports(input);
      })
      .sort((a, b) => b.info.priority - a.info.priority);

    const provider = candidates[0];

    if (!provider) {
      throw new Error("No rate determination provider found.");
    }

    return provider;
  }
}

export const rateDeterminationRegistry =
  new RateDeterminationRegistry();

rateDeterminationRegistry.register(
  new IndiaGstRateDeterminationProvider(),
);