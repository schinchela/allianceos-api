import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../../../entities";

import { getServicesRules } from "./registry";
import { toResult } from "./shared/helpers";

export function determineServicesPlaceOfSupply(
  context: PlaceOfSupplyContext,
): PlaceOfSupplyResult {

  for (const rule of getServicesRules()) {

    if (!rule.applies(context)) {
      continue;
    }

    const decision = rule.execute(context);

    if (decision.matched) {
      return toResult(decision);
    }
  }

  return {
    placeOfSupplyState:
      context.recipient.stateCode ?? null,

    placeOfSupplyCountry:
      context.recipient.countryCode,

    intraState: false,

    interState: false,

    taxTypes: ["NONE"],

    reverseCharge: false,

    zeroRated: false,

    exportSupply: false,

    importSupply: false,

    sezSupply: false,

    ruleCode: "SERVICES_UNDETERMINED",

    sectionReference: null,

    notificationReference: null,

    explanation:
      "No services place-of-supply rule matched.",

    trace: [
      "1. [WARNING] SERVICES_UNDETERMINED",
    ],
  };
}