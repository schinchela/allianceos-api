import type {
  LegislativeAsset,
} from "../entities";

export interface LegislativeAssetProvider {
  readonly providerCode: string;

  readonly providerName: string;

  readonly countryCode: string;

  readonly lawCode: string;

  readonly lawVersion: string;

  loadAssets(): LegislativeAsset[];
}

const providers: LegislativeAssetProvider[] = [];

export function registerLegislativeAssetProvider(
  provider: LegislativeAssetProvider,
): void {
  providers.push(provider);
}

export function getLegislativeAssetProviders(): LegislativeAssetProvider[] {
  return [...providers];
}

export function loadAllLegislativeAssets(): LegislativeAsset[] {
  return providers.flatMap(
    (provider) => provider.loadAssets(),
  );
}