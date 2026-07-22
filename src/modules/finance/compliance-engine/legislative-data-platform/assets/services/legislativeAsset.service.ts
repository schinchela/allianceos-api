import type {
  LegislativeAsset,
  LegislativeAssetType,
} from "../entities";

import {
  LegislativeAssetRepository,
} from "../repositories";

export class LegislativeAssetService {
  constructor(
    private readonly repository =
      new LegislativeAssetRepository(),
  ) {}

  registerAssets(
    assets: LegislativeAsset[],
  ): void {
    this.repository.register(assets);
  }

  listAssets(): LegislativeAsset[] {
    return this.repository.list();
  }

  getAssetsByType(
    assetType: LegislativeAssetType,
  ): LegislativeAsset[] {
    return this.repository.findByType(assetType);
  }

  getAssetByCode(
    assetCode: string,
  ): LegislativeAsset | undefined {
    return this.repository.findByCode(assetCode);
  }

  findEffectiveAssets(
    params: {
      countryCode: string;
      lawCode: string;
      lawVersion: string;
      assetType?: LegislativeAssetType;
      transactionDate: string;
    },
  ): LegislativeAsset[] {
    return this.repository.find(
      (asset) =>
        asset.countryCode === params.countryCode &&
        asset.lawCode === params.lawCode &&
        asset.lawVersion === params.lawVersion &&
        asset.active &&
        (!params.assetType ||
          asset.assetType === params.assetType) &&
        asset.effectiveFrom <= params.transactionDate &&
        (!asset.effectiveTo ||
          params.transactionDate <= asset.effectiveTo),
    );
  }

  clear(): void {
    this.repository.clear();
  }
}