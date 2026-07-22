/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxThreshold.registry.ts
 *
 * Package:
 * DTX-013
 */

import type {
  DirectTaxThresholdEvaluationInput,
  DirectTaxThresholdProvider,
} from "../entities";

export class DirectTaxThresholdRegistry {
  private readonly providers =
    new Map<string, DirectTaxThresholdProvider>();

  register(
    provider: DirectTaxThresholdProvider,
  ): void {
    this.providers.set(
      provider.info.providerCode,
      provider,
    );
  }

  list(): DirectTaxThresholdProvider[] {
    return [...this.providers.values()].sort(
      (left, right) =>
        right.info.priority -
        left.info.priority,
    );
  }

  resolve(
    input: DirectTaxThresholdEvaluationInput,
  ): DirectTaxThresholdProvider {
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
        "No Direct Tax Threshold Provider found.",
      );
    }

    return provider;
  }
}

export const directTaxThresholdRegistry =
  new DirectTaxThresholdRegistry();