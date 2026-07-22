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

export class AdmissionRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "ADMISSION" as const;

  readonly priority = 920;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {
    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "ADMISSION_TO_EVENT",
      "ADMISSION_TO_CULTURAL_EVENT",
      "ADMISSION_TO_ARTISTIC_EVENT",
      "ADMISSION_TO_SPORTING_EVENT",
      "ADMISSION_TO_SCIENTIFIC_EVENT",
      "ADMISSION_TO_EDUCATIONAL_EVENT",
      "ADMISSION_TO_ENTERTAINMENT_EVENT",
      "ADMISSION_TO_AMUSEMENT_PARK",
      "ADMISSION_TO_THEME_PARK",
      "ADMISSION_TO_EXHIBITION",
      "ADMISSION_TO_CONFERENCE",
      "ADMISSION_TO_FAIR",
      "ADMISSION_TO_SEMINAR",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {
    const eventLocation =
      context.performanceLocation ??
      context.recipientAddress;

    if (!eventLocation?.countryCode) {
      throw new Error(
        "Event location is required for IGST Act Section 12(6).",
      );
    }

    const placeState =
      eventLocation.stateCode ?? null;

    const placeCountry =
      eventLocation.countryCode;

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
        code: "ADMISSION_TO_EVENT",
        message:
          "Admission to cultural, artistic, sporting, scientific, educational, entertainment event, amusement park, or similar place identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_6",
        message:
          "Applied IGST Act Section 12(6): place of supply is where the event is actually held or where the park/place is located.",
      },
      {
        step: 3,
        type: "FACT",
        code: "EVENT_LOCATION",
        message:
          `Event/place located in ${placeCountry}${placeState ? `-${placeState}` : ""}.`,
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
        determineDomesticTaxTypes(
          interState,
        ),
      explanation:
        "For admission to cultural, artistic, sporting, scientific, educational, entertainment events, amusement parks or similar places, the place of supply is where the event is actually held or where the park/place is located.",
      trace,
      sectionReference:
        "IGST Act, Section 12(6)",
      notificationReference:
        null,
      reverseCharge: false,
      zeroRated: false,
      exportSupply: false,
      importSupply: false,
      sezSupply:
        context.isSezSupply,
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