import {
  registerReverseChargeProvider,
} from "./reverseCharge.registry";

import {
  IndiaGstReverseChargeProvider,
} from "../providers";

registerReverseChargeProvider(
  new IndiaGstReverseChargeProvider(),
);