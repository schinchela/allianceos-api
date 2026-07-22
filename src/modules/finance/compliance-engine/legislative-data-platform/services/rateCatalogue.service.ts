import type { LegislativeAsset } from "../entities";
import { LegislativeAssetService } from "./legislativeAsset.service";

export class RateCatalogueService {
  private readonly assets = new LegislativeAssetService();

  list(countryCode: string, lawCode: string, lawVersion: string): LegislativeAsset[] {
    return this.assets.getRates(countryCode, lawCode, lawVersion);
  }

  first(countryCode: string, lawCode: string, lawVersion: string): LegislativeAsset | null {
    return this.list(countryCode, lawCode, lawVersion)[0] ?? null;
  }
}