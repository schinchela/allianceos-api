/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxRate.registry.ts
 *
 * Package:
 * DTX-018
 */

import type {
  DirectTaxRateEvaluationInput,
  DirectTaxRateProvider,
} from "../entities";

export class DirectTaxRateRegistry {
  private readonly providers =
    new Map<string, DirectTaxRateProvider>();

  register(
    provider: DirectTaxRateProvider,
  ): void {
    this.providers.set(
      provider.info.providerCode,
      provider,
    );
  }

  list(): DirectTaxRateProvider[] {
    return [...this.providers.values()].sort(
      (left, right) =>
        right.info.priority -
        left.info.priority,
    );
  }

  resolve(
    input: DirectTaxRateEvaluationInput,
  ): DirectTaxRateProvider {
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
        "No Direct Tax Rate Provider found.",
      );
    }

    return provider;
  }
}

export const directTaxRateRegistry =
  new DirectTaxRateRegistry();