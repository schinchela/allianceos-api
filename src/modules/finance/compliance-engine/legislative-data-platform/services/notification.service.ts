import type { LegislativeAsset } from "../entities";
import { LegislativeAssetService } from "./legislativeAsset.service";

export class NotificationService {
  private readonly assets = new LegislativeAssetService();

  list(countryCode: string, lawCode: string, lawVersion: string): LegislativeAsset[] {
    return this.assets.getNotifications(countryCode, lawCode, lawVersion);
  }
}