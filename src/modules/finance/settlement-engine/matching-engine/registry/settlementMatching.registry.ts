import type {
  SettlementMatchingContext,
} from "../entities";

import type {
  SettlementMatchingProvider,
} from "../providers";

export class SettlementMatchingRegistry {
  private readonly providers =
    new Map<string, SettlementMatchingProvider>();

  register(
    provider: SettlementMatchingProvider,
  ): void {
    this.providers.set(provider.strategy, provider);
  }

  list(): SettlementMatchingProvider[] {
    return Array.from(this.providers.values());
  }

  resolve(
    context: SettlementMatchingContext,
  ): SettlementMatchingProvider | null {
    const provider =
      this.providers.get(context.strategy);

    if (provider?.supports(context)) {
      return provider;
    }

    return (
      this.list().find((candidate) =>
        candidate.supports(context),
      ) ?? null
    );
  }
}

export const settlementMatchingRegistry =
  new SettlementMatchingRegistry();