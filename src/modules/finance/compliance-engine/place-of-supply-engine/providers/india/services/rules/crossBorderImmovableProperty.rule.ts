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

interface CrossBorderImmovableFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderImmovablePropertyRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_IMMOVABLE_PROPERTY" as const;

  readonly priority = 1200;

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

    return !!context.immovablePropertyLocation;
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
        code: "IMMOVABLE_PROPERTY",
        message:
          "Cross-border immovable property service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_4",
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
        facts.explanation,

      trace,

      sectionReference:
        "IGST Act, Section 13(4)",

      notificationReference: null,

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
  ): CrossBorderImmovableFacts {

    const property =
      context.immovablePropertyLocation;

    this.assertAddress(
      property,
      "Immovable property location is required for Section 13(4).",
    );

    return {
      place: property,

      explanation:
        "Under IGST Act Section 13(4), services supplied directly in relation to an immovable property have the place of supply at the location of that immovable property.",

      traceMessage:
        "Applied Section 13(4): place of supply is the location of the immovable property.",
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
