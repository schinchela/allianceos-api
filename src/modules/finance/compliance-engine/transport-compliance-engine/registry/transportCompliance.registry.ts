import type {
  TransportComplianceInput,
} from "../entities";

import {
  IndiaGstEWayBillProvider,
  type TransportComplianceProvider,
} from "../providers";

export class TransportComplianceRegistry {
  private readonly providers = new Map<string, TransportComplianceProvider>();

  register(provider: TransportComplianceProvider): void {
    this.providers.set(provider.info.providerCode, provider);
  }

  list(): TransportComplianceProvider[] {
    return [...this.providers.values()];
  }

  resolve(input: TransportComplianceInput): TransportComplianceProvider {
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
      throw new Error("No transport compliance provider found.");
    }

    return provider;
  }
}

export const transportComplianceRegistry =
  new TransportComplianceRegistry();

transportComplianceRegistry.register(new IndiaGstEWayBillProvider());