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

interface IntermediaryFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderIntermediaryRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_INTERMEDIARY" as const;

  readonly priority = 1500;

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

    return this.isIntermediary(context);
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
        code: "INTERMEDIARY_SERVICE",
        message:
          "Intermediary service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_8_B",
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

      taxTypes: determineDomesticTaxTypes(
        interState,
      ),

      explanation: facts.explanation,

      trace,

      sectionReference:
        "IGST Act, Section 13(8)(b)",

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
  ): IntermediaryFacts {

    const supplierLocation =
      context.supplierAddress;

    this.assertAddress(
      supplierLocation,
      "Supplier location is required for intermediary services.",
    );

    return {

      place: supplierLocation,

      explanation:
        "Under IGST Act Section 13(8)(b), the place of supply of intermediary services is the location of the supplier of services.",

      traceMessage:
        "Applied Section 13(8)(b): place of supply is the supplier's location.",
    };
  }
    private isIntermediary(
    context: PlaceOfSupplyContext,
  ): boolean {
    if (
      (context as PlaceOfSupplyContext & {
        isIntermediaryService?: boolean;
      }).isIntermediaryService === true
    ) {
      return true;
    }

    const category = this.getServiceCategory(context);

    return [
      "INTERMEDIARY",
      "COMMISSION_AGENT",
      "SALES_AGENT",
      "BUYING_AGENT",
      "BROKER",
      "CUSTOMS_BROKER",
      "FREIGHT_BROKER",
      "INSURANCE_BROKER",
      "STOCK_BROKER",
      "MARKETING_AGENT",
      "BOOKING_AGENT",
      "TRAVEL_AGENT",
      "REAL_ESTATE_BROKER",
    ].includes(category ?? "");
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

  private assertAddress(
    address: PlaceOfSupplyAddress | null | undefined,
    message: string,
  ): asserts address is PlaceOfSupplyAddress {
    if (!address?.countryCode) {
      throw new Error(message);
    }
  }
}