import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../../entities";

import {
  determineGoodsPlaceOfSupplyFromRules,
} from "./goods";

export function determineGoodsPlaceOfSupply(
  context: PlaceOfSupplyContext,
): PlaceOfSupplyResult {
  return determineGoodsPlaceOfSupplyFromRules(context);
}