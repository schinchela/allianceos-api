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

interface CrossBorderDecisionFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderGeneralRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "CROSS_BORDER_GENERAL" as const;

  readonly priority = 1000;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    return (
      context.supplier.countryCode !==
        context.recipient.countryCode ||
      context.isImport ||
      context.isExport
    );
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
        code: "CROSS_BORDER_SERVICE",
        message:
          "Cross-border service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_2",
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
        "IGST Act, Section 13(2)",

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
  ): CrossBorderDecisionFacts {

    const recipientLocation =
      context.recipientAddress;

    if (recipientLocation?.countryCode) {

      return {

        place: recipientLocation,

        explanation:
          "Under IGST Act Section 13(2), where no specific cross-border rule applies, the place of supply is the location of the recipient of services.",

        traceMessage:
          "Recipient location determined. Applied recipient-location rule.",
      };
    }

    const supplierLocation =
      context.supplierAddress;

    this.assertAddress(
      supplierLocation,
      "Supplier address is required when recipient location cannot be determined.",
    );

    return {

      place: supplierLocation,

      explanation:
        "Recipient location cannot be determined. Under IGST Act Section 13(2), the place of supply defaults to the supplier's location.",

      traceMessage:
        "Recipient location unavailable. Applied supplier-location fallback.",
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