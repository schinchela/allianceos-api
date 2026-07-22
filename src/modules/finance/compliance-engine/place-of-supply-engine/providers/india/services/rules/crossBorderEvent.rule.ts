import type {
  PlaceOfSupplyAddress,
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

interface CrossBorderEventFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderEventRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_EVENT" as const;

  readonly priority = 1300;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const crossBorder =
      context.isImport ||
      context.isExport ||
      context.supplier.countryCode !==
        context.recipient.countryCode;

    if (!crossBorder) {
      return false;
    }

    const category =
  (context as PlaceOfSupplyContext & {
    serviceCategory?: string | null;
  }).serviceCategory ?? null;

return [
  "INTERNATIONAL_EVENT",
  "INTERNATIONAL_CONFERENCE",
  "INTERNATIONAL_EXHIBITION",
  "INTERNATIONAL_FAIR",
  "INTERNATIONAL_CELEBRATION",
  "INTERNATIONAL_SPORTING_EVENT",
  "INTERNATIONAL_CULTURAL_EVENT",
  "INTERNATIONAL_ARTISTIC_EVENT",
  "INTERNATIONAL_SCIENTIFIC_EVENT",
  "INTERNATIONAL_EDUCATIONAL_EVENT",
  "INTERNATIONAL_ENTERTAINMENT_EVENT",
].includes(category ?? "");

  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const facts =
      this.evaluate(context);

    const placeState =
      facts.place.stateCode ?? null;

    const placeCountry =
      facts.place.countryCode;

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
        code: "EVENT_SERVICE",
        message:
          "Cross-border event service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_5",
        message:
          facts.traceMessage,
      },
      {
        step: 3,
        type: "DECISION",
        code:
          interState
            ? "INTER_STATE_SUPPLY"
            : "INTRA_STATE_SUPPLY",
        message:
          interState
            ? "IGST applicable."
            : "CGST and SGST applicable.",
      },
    ];

    return {

      matched: true,

      ruleCode:
        this.ruleCode,

      placeOfSupplyState:
        placeState,

      placeOfSupplyCountry:
        placeCountry,

      intraState,

      interState,

      taxTypes:
        determineDomesticTaxTypes(
          interState,
        ),

      explanation:
        facts.explanation,

      trace,

      sectionReference:
        "IGST Act, Section 13(5)",

      notificationReference:
        null,

      reverseCharge:
        context.isReverseCharge,

      zeroRated:
        context.isExport,

      exportSupply:
        context.isExport,

      importSupply:
        context.isImport,

      sezSupply:
        context.isSezSupply,
    };
  }
    private evaluate(
    context: PlaceOfSupplyContext,
  ): CrossBorderEventFacts {

    const place =
      context.performanceLocation;

    this.assertAddress(
      place,
      "Event location is required for Section 13(5).",
    );

    return {

      place,

      explanation:
        "Under IGST Act Section 13(5), the place of supply for admission to, or organisation of, cultural, artistic, sporting, scientific, educational, entertainment or similar events is the place where the event is actually held.",

      traceMessage:
        "Applied Section 13(5): place of supply is the location where the event is actually held.",
    };
  }

  private assertAddress(
    address:
      | PlaceOfSupplyAddress
      | null
      | undefined,
    message: string,
  ): asserts address is PlaceOfSupplyAddress {

    if (!address?.countryCode) {
      throw new Error(message);
    }
  }
}
