/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTax.registry.ts
 *
 * Package:
 * DTX-001
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import {
  IndiaDirectTaxProvider,
  type DirectTaxEngineProvider,
} from "../providers";

export class DirectTaxRegistry {
  private readonly providers = new Map<
    string,
    DirectTaxEngineProvider
  >();

  register(
    provider: DirectTaxEngineProvider,
  ): void {
    this.providers.set(
      provider.info.providerCode,
      provider,
    );
  }

  list(): DirectTaxEngineProvider[] {
    return [...this.providers.values()];
  }

  resolve(
    input: ComplianceCalculationInput,
  ): DirectTaxEngineProvider {
    const candidates = [...this.providers.values()]
      .filter((provider) => {
        if (!provider.info.enabled) {
          return false;
        }

        if (
          provider.info.effectiveFrom >
          input.context.transactionDate
        ) {
          return false;
        }

        if (
          provider.info.effectiveTo &&
          provider.info.effectiveTo <
            input.context.transactionDate
        ) {
          return false;
        }

        return provider.supports(input);
      })
      .sort(
        (left, right) =>
          right.info.priority -
          left.info.priority,
      );

    const provider = candidates[0];

    if (!provider) {
      throw new Error(
        "No direct tax provider found.",
      );
    }

    return provider;
  }
}

export const directTaxRegistry =
  new DirectTaxRegistry();

directTaxRegistry.register(
  new IndiaDirectTaxProvider(),
);