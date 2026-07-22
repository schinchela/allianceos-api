import type {
  PlaceOfSupplyContext,
} from "../../../../entities";

import {
  determineDomesticTaxTypes,
  determineInterState,
  determineIntraState,
} from "../shared/helpers";

import type {
  DecisionTraceStep,
  ServicesPlaceOfSupplyRuleProvider,
  ServicesRuleDecision,
} from "../shared/types";

export class OnboardServiceRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "ONBOARD_SERVICE" as const;

  readonly priority = 880;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "ONBOARD_SERVICE",
      "AIRLINE_ONBOARD",
      "TRAIN_ONBOARD",
      "SHIP_ONBOARD",
      "CRUISE_ONBOARD",
      "FERRY_ONBOARD",
      "BUS_ONBOARD",
      "INFLIGHT_CATERING",
      "ONBOARD_WIFI",
      "ONBOARD_ENTERTAINMENT",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const departure =
      context.onboardLocation ??
      context.performanceLocation;

    if (!departure?.countryCode) {
      throw new Error(
        "First scheduled point of departure is required for Section 12(10).",
      );
    }

    const placeState =
      departure.stateCode ?? null;

    const placeCountry =
      departure.countryCode;

    const intraState =
      determineIntraState(
        context.supplier.stateCode,
        placeState,
        context.supplier.countryCode,
        placeCountry,
      );

    const interState =
      determineInterState(
        intraState,
      );

    const trace: DecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "ONBOARD_SERVICE",
        message:
          "On-board passenger transport service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_10",
        message:
          "Applied IGST Act Section 12(10).",
      },
      {
        step: 3,
        type: "FACT",
        code: "FIRST_DEPARTURE",
        message:
          `First scheduled departure ${placeCountry}${placeState ? `-${placeState}` : ""}.`,
      },
    ];

    return {
      matched: true,

      ruleCode: this.ruleCode,

      placeOfSupplyState: placeState,

      placeOfSupplyCountry: placeCountry,

      intraState,

      interState,

      taxTypes:
        determineDomesticTaxTypes(interState),

      explanation:
        "For services supplied on board a conveyance during passenger transportation, the place of supply is the first scheduled point of departure of the conveyance for the journey.",

      trace,

      sectionReference:
        "IGST Act, Section 12(10)",

      notificationReference: null,

      reverseCharge: false,

      zeroRated: false,

      exportSupply: false,

      importSupply: false,

      sezSupply: context.isSezSupply,
    };
  }

  private getServiceCategory(
    context: PlaceOfSupplyContext,
  ): string | null {

    return (
      (context as PlaceOfSupplyContext & {
        serviceCategory?: string | null;
      }).serviceCategory ?? null
    );
  }
}