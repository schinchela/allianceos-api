import type {
  LegislativeAsset,
} from "../../entities";

import type {
  LegislativeAssetProvider,
} from "../../registry";

import {
  indiaGstRateAssets,
} from "./data/indiaGstRateAssets";

import { indiaGstHsnAssets } from "./data/indiaGstHsnAssets";
import { indiaGstSacAssets } from "./data/indiaGstSacAssets";
import { indiaGstRcmAssets } from "./data/indiaGstRcmAssets";

export class IndiaGstLegislativeAssetProvider
  implements LegislativeAssetProvider
{
  readonly providerCode = "INDIA_GST_2017";

  readonly providerName =
    "India GST Legislative Asset Provider";

  readonly countryCode = "IN";

  readonly lawCode = "INDIA_GST";

  readonly lawVersion = "2017";

  loadAssets(): LegislativeAsset[] {
    return [
  ...indiaGstRateAssets,
  ...indiaGstHsnAssets,
  ...indiaGstSacAssets,
  ...indiaGstRcmAssets,
];
  }
}