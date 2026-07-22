import { legislativeAssetRegistry } from "./legislativeAsset.registry";

legislativeAssetRegistry.register({
  assetId: "asset_india_gst_country_pack_2017",
  assetType: "COUNTRY_PACK",
  countryCode: "IN",
  lawCode: "INDIA_GST",
  lawVersion: "2017",
  assetCode: "INDIA_GST_PACK_2017",
  assetName: "India GST Country Pack 2017",
  version: "1.0.0",
  effectiveFrom: "2017-07-01",
  effectiveTo: null,
  enabled: true,
  metadata: {
    description: "Core India GST legislative pack.",
  },
});

legislativeAssetRegistry.register({
  assetId: "asset_india_gst_notification_01_2017_ctr",
  assetType: "NOTIFICATION",
  countryCode: "IN",
  lawCode: "INDIA_GST",
  lawVersion: "2017",
  assetCode: "01_2017_CTR",
  assetName: "Notification No. 01/2017-Central Tax (Rate)",
  version: "1.0.0",
  effectiveFrom: "2017-07-01",
  effectiveTo: null,
  enabled: true,
  metadata: {
    notificationNumber: "01/2017-CT(R)",
    description: "GST rate notification for goods and services.",
  },
});

legislativeAssetRegistry.register({
  assetId: "asset_india_gst_rate_default_18",
  assetType: "RATE",
  countryCode: "IN",
  lawCode: "INDIA_GST",
  lawVersion: "2017",
  assetCode: "GST_RATE_18_DEFAULT",
  assetName: "Default GST Rate 18%",
  version: "1.0.0",
  effectiveFrom: "2017-07-01",
  effectiveTo: null,
  enabled: true,
  metadata: {
    gstRate: 18,
    cgstRate: 9,
    sgstRate: 9,
    igstRate: 18,
    cessRate: 0,
    notificationAssetId: "asset_india_gst_notification_01_2017_ctr",
  },
});