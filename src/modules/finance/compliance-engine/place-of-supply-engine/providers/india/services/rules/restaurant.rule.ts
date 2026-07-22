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

export class RestaurantRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "RESTAURANT" as const;

  readonly priority = 940;

  applies(context: PlaceOfSupplyContext): boolean {
    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "RESTAURANT",
      "CATERING",
      "PERSONAL_GROOMING",
      "FITNESS",
      "BEAUTY_TREATMENT",
      "HEALTH_SERVICE",
      "COSMETIC_SURGERY",
      "PLASTIC_SURGERY",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {
    const location =
      context.performanceLocation ??
      context.recipientAddress;

    if (!location?.countryCode) {
      throw new Error(
        "Performance location is required for IGST Act Section 12(4).",
      );
    }

    const placeOfSupplyState =
      location.stateCode ?? null;

    const placeOfSupplyCountry =
      location.countryCode;

    const intraState = determineIntraState(
      context.supplier.stateCode,
      placeOfSupplyState,
      context.supplier.countryCode,
      placeOfSupplyCountry,
    );

    const interState = determineInterState(intraState);

    const trace: DecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "PHYSICAL_PERFORMANCE_SERVICE",
        message:
          "Restaurant, catering, personal grooming, fitness, beauty, health, cosmetic, or plastic surgery service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_4",
        message:
          "Applied IGST Act Section 12(4): place of supply is where services are actually performed.",
      },
      {
        step: 3,
        type: "FACT",
        code: "PERFORMANCE_LOCATION",
        message:
          `Service performed in ${placeOfSupplyCountry}${
            placeOfSupplyState ? `-${placeOfSupplyState}` : ""
          }.`,
      },
    ];

    return {
      matched: true,
      ruleCode: this.ruleCode,
      placeOfSupplyState,
      placeOfSupplyCountry,
      intraState,
      interState,
      taxTypes: determineDomesticTaxTypes(interState),
      explanation:
        "For restaurant, catering, personal grooming, fitness, beauty treatment, health service including cosmetic and plastic surgery, the place of supply is the place where the services are actually performed.",
      trace,
      sectionReference: "IGST Act, Section 12(4)",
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