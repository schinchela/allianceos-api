import type {
  LegislativeAsset,
  LegislativeAssetType,
} from "../entities";

export class LegislativeAssetRepository {
  private readonly assets: LegislativeAsset[] = [];

  register(
    assets: LegislativeAsset[],
  ): void {
    this.assets.push(...assets);
  }

  list(): LegislativeAsset[] {
    return [...this.assets];
  }

  findByType(
    assetType: LegislativeAssetType,
  ): LegislativeAsset[] {
    return this.assets.filter(
      (asset) => asset.assetType === assetType,
    );
  }

  findByCode(
    assetCode: string,
  ): LegislativeAsset | undefined {
    return this.assets.find(
      (asset) => asset.assetCode === assetCode,
    );
  }

  find(
    predicate: (
      asset: LegislativeAsset,
    ) => boolean,
  ): LegislativeAsset[] {
    return this.assets.filter(predicate);
  }

  clear(): void {
    this.assets.length = 0;
  }
}