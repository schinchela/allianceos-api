import type { LegislativeAsset } from "../entities";
import { LegislativeAssetService } from "./legislativeAsset.service";

export class ExemptionService {
  private readonly assets = new LegislativeAssetService();

  list(countryCode: string, lawCode: string, lawVersion: string): LegislativeAsset[] {
    return this.assets.list({
      countryCode,
      lawCode,
      lawVersion,
      assetType: "EXEMPTION",
      enabledOnly: true,
    });
  }
}