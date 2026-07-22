import type {
  ValuationInput,
} from "../entities";

import {
  IndiaGstValuationProvider,
  type ValuationProvider,
} from "../providers";

export class ValuationRegistry {
  private readonly providers = new Map<string, ValuationProvider>();

  register(provider: ValuationProvider): void {
    this.providers.set(provider.info.providerCode, provider);
  }

  list(): ValuationProvider[] {
    return [...this.providers.values()];
  }

  resolve(input: ValuationInput): ValuationProvider {
    const candidates = [...this.providers.values()]
      .filter((provider) => {
        if (!provider.info.enabled) return false;
        if (provider.info.effectiveFrom > input.transactionDate) return false;
        if (
          provider.info.effectiveTo &&
          provider.info.effectiveTo < input.transactionDate
        ) {
          return false;
        }

        return provider.supports(input);
      })
      .sort((a, b) => b.info.priority - a.info.priority);

    const provider = candidates[0];

    if (!provider) {
      throw new Error("No valuation provider found.");
    }

    return provider;
  }
}

export const valuationRegistry = new ValuationRegistry();

valuationRegistry.register(new IndiaGstValuationProvider());