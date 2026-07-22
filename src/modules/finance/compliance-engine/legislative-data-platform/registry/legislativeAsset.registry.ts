import type {
  LegislativeAsset,
  LegislativeAssetType,
} from "../entities";

export class LegislativeAssetRegistry {
  private readonly assets = new Map<string, LegislativeAsset>();

  register(asset: LegislativeAsset): void {
    this.assets.set(asset.assetId, asset);
  }

  get(assetId: string): LegislativeAsset | null {
    return this.assets.get(assetId) ?? null;
  }

  list(params?: {
    countryCode?: string;
    lawCode?: string;
    lawVersion?: string;
    assetType?: LegislativeAssetType;
    enabledOnly?: boolean;
  }): LegislativeAsset[] {
    return [...this.assets.values()].filter((asset) => {
      if (params?.countryCode && asset.countryCode !== params.countryCode) return false;
      if (params?.lawCode && asset.lawCode !== params.lawCode) return false;
      if (params?.lawVersion && asset.lawVersion !== params.lawVersion) return false;
      if (params?.assetType && asset.assetType !== params.assetType) return false;
      if (params?.enabledOnly && !asset.enabled) return false;

      return true;
    });
  }
}

export const legislativeAssetRegistry = new LegislativeAssetRegistry();