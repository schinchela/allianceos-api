import type { LegislativeAsset } from "../entities";
import { LegislativeAssetService } from "./legislativeAsset.service";

export class ReturnMappingService {
  private readonly assets = new LegislativeAssetService();

  list(countryCode: string, lawCode: string, lawVersion: string): LegislativeAsset[] {
    return this.assets.list({
      countryCode,
      lawCode,
      lawVersion,
      assetType: "RETURN_MAPPING",
      enabledOnly: true,
    });
  }
}