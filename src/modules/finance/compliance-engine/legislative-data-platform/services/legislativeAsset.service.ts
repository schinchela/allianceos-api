import type {
  LegislativeAsset,
  LegislativeAssetType,
} from "../entities";

import {
  legislativeAssetRegistry,
} from "../registry";

export class LegislativeAssetService {
  list(params?: {
    countryCode?: string;
    lawCode?: string;
    lawVersion?: string;
    assetType?: LegislativeAssetType;
    enabledOnly?: boolean;
  }): LegislativeAsset[] {
    return legislativeAssetRegistry.list(params);
  }

  get(
    assetId: string,
  ): LegislativeAsset | null {
    return legislativeAssetRegistry.get(assetId);
  }

  getCountryPack(
    countryCode: string,
    lawCode: string,
    lawVersion: string,
  ): LegislativeAsset | null {
    return (
      legislativeAssetRegistry.list({
        countryCode,
        lawCode,
        lawVersion,
        assetType: "COUNTRY_PACK",
        enabledOnly: true,
      })[0] ?? null
    );
  }

  getNotifications(
    countryCode: string,
    lawCode: string,
    lawVersion: string,
  ): LegislativeAsset[] {
    return legislativeAssetRegistry.list({
      countryCode,
      lawCode,
      lawVersion,
      assetType: "NOTIFICATION",
      enabledOnly: true,
    });
  }

  getRates(
    countryCode: string,
    lawCode: string,
    lawVersion: string,
  ): LegislativeAsset[] {
    return legislativeAssetRegistry.list({
      countryCode,
      lawCode,
      lawVersion,
      assetType: "RATE",
      enabledOnly: true,
    });
  }
}