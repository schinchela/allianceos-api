import type {
  ReportingMappingInput,
} from "../entities";

import {
  IndiaGstReportingMappingProvider,
  type ReportingMappingProvider,
} from "../providers";

export class ReportingMappingRegistry {
  private readonly providers = new Map<string, ReportingMappingProvider>();

  register(provider: ReportingMappingProvider): void {
    this.providers.set(provider.info.providerCode, provider);
  }

  list(): ReportingMappingProvider[] {
    return [...this.providers.values()];
  }

  resolve(input: ReportingMappingInput): ReportingMappingProvider {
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
      throw new Error("No reporting mapping provider found.");
    }

    return provider;
  }
}

export const reportingMappingRegistry = new ReportingMappingRegistry();

reportingMappingRegistry.register(new IndiaGstReportingMappingProvider());