import type {
  EInvoiceInput,
} from "../entities";

import {
  IndiaGstEInvoiceProvider,
  type EInvoiceProvider,
} from "../providers";

export class EInvoiceRegistry {
  private readonly providers = new Map<string, EInvoiceProvider>();

  register(provider: EInvoiceProvider): void {
    this.providers.set(provider.info.providerCode, provider);
  }

  list(): EInvoiceProvider[] {
    return [...this.providers.values()];
  }

  resolve(input: EInvoiceInput): EInvoiceProvider {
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
      throw new Error("No e-Invoice provider found.");
    }

    return provider;
  }
}

export const eInvoiceRegistry = new EInvoiceRegistry();

eInvoiceRegistry.register(new IndiaGstEInvoiceProvider());