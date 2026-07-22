import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../entities";

import type {
  PlaceOfSupplyProvider,
} from "./placeOfSupply.provider";

export class DefaultPlaceOfSupplyProvider
  implements PlaceOfSupplyProvider
{
  readonly info = {
    providerCode: "GLOBAL_DEFAULT_POS",

    providerName: "Global Default Place of Supply",

    countryCode: "GLOBAL",

    lawCode: "GLOBAL",

    lawVersion: "1.0",

    effectiveFrom: "1900-01-01",

    priority: 0,

    enabled: true,
  };

  supports(): boolean {
    return true;
  }

  async determine(
    context: PlaceOfSupplyContext,
  ): Promise<PlaceOfSupplyResult> {

    return {
      placeOfSupplyCountry:
        context.recipient.countryCode,

      placeOfSupplyState:
        context.recipient.stateCode ?? null,

      intraState: false,

      interState: false,

      taxTypes: ["NONE"],

      reverseCharge: false,

      zeroRated: false,

      exportSupply: false,

      importSupply: false,

      sezSupply: false,

      ruleCode: "GLOBAL_DEFAULT",

      sectionReference: null,

      notificationReference: null,

      explanation:
        "Default global provider used.",

      trace: [
        "Default provider selected.",
      ],
    };
  }
}