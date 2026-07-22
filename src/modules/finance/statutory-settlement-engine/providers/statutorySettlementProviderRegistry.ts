import type {
  StatutorySettlementGenerationContext,
} from "./statutorySettlementProvider.types";

import type {
  StatutorySettlementProvider,
} from "./statutorySettlementProvider";

export class StatutorySettlementProviderRegistry {
  private readonly providers:
    StatutorySettlementProvider[] = [];

  register(
    provider: StatutorySettlementProvider,
  ): void {
    const exists =
      this.providers.some(
        (registered) =>
          registered.providerCode ===
          provider.providerCode,
      );

    if (!exists) {
      this.providers.push(provider);
    }
  }

  resolve(
    context: StatutorySettlementGenerationContext,
  ): StatutorySettlementProvider {
    const provider =
      this.providers.find((candidate) =>
        candidate.supports(context),
      );

    if (!provider) {
      throw new Error(
        "No Statutory Settlement Provider registered for this context.",
      );
    }

    return provider;
  }

  list(): StatutorySettlementProvider[] {
    return [...this.providers];
  }
}

export const statutorySettlementProviderRegistry =
  new StatutorySettlementProviderRegistry();