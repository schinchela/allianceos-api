import type {
  ItcEligibilityInput,
} from "../entities";

import {
  IndiaGstItcEligibilityProvider,
  type ItcEligibilityProvider,
} from "../providers";

export class ItcEligibilityRegistry {
  private readonly providers = new Map<string, ItcEligibilityProvider>();

  register(provider: ItcEligibilityProvider): void {
    this.providers.set(provider.info.providerCode, provider);
  }

  list(): ItcEligibilityProvider[] {
    return [...this.providers.values()];
  }

  resolve(input: ItcEligibilityInput): ItcEligibilityProvider {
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
      throw new Error("No ITC eligibility provider found.");
    }

    return provider;
  }
}

export const itcEligibilityRegistry = new ItcEligibilityRegistry();

itcEligibilityRegistry.register(new IndiaGstItcEligibilityProvider());