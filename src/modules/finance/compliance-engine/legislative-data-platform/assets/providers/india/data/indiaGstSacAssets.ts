import type {
  LegislativeAsset,
} from "../../../entities";

export const indiaGstSacAssets: LegislativeAsset[] = [
  {
    assetId: "sac_9983",
    assetCode: "SAC_9983",
    assetName: "Consulting Services",
    assetType: "SAC",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    active: true,
    metadata: {
      classificationCode: "9983",
      description: "Other professional, technical and business services",
      defaultRateAssetCode: "11_2017_SERVICES_9983",
    },
  },

  {
    assetId: "sac_9963",
    assetCode: "SAC_9963",
    assetName: "Restaurant Services",
    assetType: "SAC",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    active: true,
    metadata: {
      classificationCode: "9963",
      description: "Restaurant and food serving services",
      defaultRateAssetCode: "11_2017_SERVICES_9963",
    },
  },
];