import {
  registerLegislativeAssetProvider,
} from "./registry";

import {
  IndiaGstLegislativeAssetProvider,
} from "./providers";

registerLegislativeAssetProvider(
  new IndiaGstLegislativeAssetProvider(),
);