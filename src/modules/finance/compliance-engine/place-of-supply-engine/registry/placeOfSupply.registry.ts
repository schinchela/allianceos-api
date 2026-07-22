import type {
  PlaceOfSupplyContext,
} from "../entities";

import {
  DefaultPlaceOfSupplyProvider,
  type PlaceOfSupplyProvider,
} from "../providers";

export class PlaceOfSupplyRegistry {
  private readonly providers = new Map<string, PlaceOfSupplyProvider>();

  private readonly defaultProvider =
    new DefaultPlaceOfSupplyProvider();

  register(
    provider: PlaceOfSupplyProvider,
  ): void {
    this.providers.set(
      provider.info.providerCode,
      provider,
    );
  }

  get(
    providerCode: string,
  ): PlaceOfSupplyProvider | null {
    return (
      this.providers.get(providerCode) ??
      null
    );
  }

  list(): PlaceOfSupplyProvider[] {
    return [
      ...this.providers.values(),
    ];
  }

  resolve(
    context: PlaceOfSupplyContext,
  ): PlaceOfSupplyProvider {

    const candidates = [
      ...this.providers.values(),
    ]
      .filter((provider) => {
        if (!provider.info.enabled) {
          return false;
        }

        if (
          provider.info.effectiveFrom >
          context.transactionDate
        ) {
          return false;
        }

        if (
          provider.info.effectiveTo &&
          provider.info.effectiveTo <
            context.transactionDate
        ) {
          return false;
        }

        return provider.supports(context);
      })
      .sort((a, b) => {
        return (
          b.info.priority -
          a.info.priority
        );
      });

    return (
      candidates[0] ??
      this.defaultProvider
    );
  }
}

export const placeOfSupplyRegistry =
  new PlaceOfSupplyRegistry();