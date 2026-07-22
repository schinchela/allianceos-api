/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxCalculation.registry.ts
 *
 * Package:
 * DTX-019
 */

import type {
  DirectTaxCalculationInput,
  DirectTaxCalculationProvider,
} from "../providers";

export class DirectTaxCalculationRegistry {
  private readonly providers =
    new Map<string, DirectTaxCalculationProvider>();

  register(
    provider: DirectTaxCalculationProvider,
  ): void {
    this.providers.set(
      provider.info.providerCode,
      provider,
    );
  }

  list(): DirectTaxCalculationProvider[] {
    return [...this.providers.values()].sort(
      (left, right) =>
        right.info.priority -
        left.info.priority,
    );
  }

  resolve(
    input: DirectTaxCalculationInput,
  ): DirectTaxCalculationProvider {
    const transactionDate =
      input.input.context.transactionDate;

    const provider = this.list().find(
      (candidate) => {
        if (!candidate.info.enabled) {
          return false;
        }

        if (
          candidate.info.effectiveFrom >
          transactionDate
        ) {
          return false;
        }

        if (
          candidate.info.effectiveTo &&
          candidate.info.effectiveTo <
            transactionDate
        ) {
          return false;
        }

        return candidate.supports(input);
      },
    );

    if (!provider) {
      throw new Error(
        "No Direct Tax Calculation Provider found.",
      );
    }

    return provider;
  }
}

export const directTaxCalculationRegistry =
  new DirectTaxCalculationRegistry();