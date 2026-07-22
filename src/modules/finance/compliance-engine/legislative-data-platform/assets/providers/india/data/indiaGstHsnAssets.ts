import type {
  LegislativeAsset,
} from "../../../entities";

export const indiaGstHsnAssets: LegislativeAsset[] = [
  {
    assetId: "hsn_8504",
    assetCode: "HSN_8504",
    assetName: "Electrical transformers",
    assetType: "HSN",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    active: true,
    metadata: {
      classificationCode: "8504",
      description: "Electrical transformers, static converters and inductors",
      defaultRateAssetCode: "01_2017_GOODS_8504",
    },
  },

  {
    assetId: "hsn_8703",
    assetCode: "HSN_8703",
    assetName: "Motor cars",
    assetType: "HSN",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    active: true,
    metadata: {
      classificationCode: "8703",
      description: "Motor cars and other motor vehicles",
      defaultRateAssetCode: "01_2017_GOODS_8703",
    },
  },
];