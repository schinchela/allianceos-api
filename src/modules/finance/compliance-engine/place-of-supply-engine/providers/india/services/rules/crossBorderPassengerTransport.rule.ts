import type {
  PlaceOfSupplyAddress,
  PlaceOfSupplyContext,
} from "../../../../entities";

import {
  determineDomesticTaxTypes,
  determineInterState,
  determineIntraState,
} from "../shared/helpers";

import {
  ServiceCategories,
} from "../../../../../shared/constants/serviceCategories";

import type {
  DecisionTraceStep,
  ServicesPlaceOfSupplyRuleProvider,
  ServicesRuleDecision,
} from "../shared/types";

interface PassengerTransportFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderPassengerTransportRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "CROSS_BORDER_PASSENGER_TRANSPORT" as const;

  readonly priority = 1440;

  applies(context: PlaceOfSupplyContext): boolean {
    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const crossBorder =
      context.isImport ||
      context.isExport ||
      context.supplier.countryCode !== context.recipient.countryCode;

    if (!crossBorder) {
      return false;
    }

    return (
      this.getServiceCategory(context) ===
      ServiceCategories.PASSENGER_TRANSPORT
    );
  }

  execute(context: PlaceOfSupplyContext): ServicesRuleDecision {
    const facts = this.evaluate(context);

    const placeState = facts.place.stateCode ?? null;
    const placeCountry = facts.place.countryCode;

    const intraState = determineIntraState(
      context.supplier.stateCode,
      placeState,
      context.supplier.countryCode,
      placeCountry,
    );

    const interState = determineInterState(intraState);

    const trace: DecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "PASSENGER_TRANSPORT",
        message: "Cross-border passenger transport service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_10",
        message: facts.traceMessage,
      },
      {
        step: 3,
        type: "DECISION",
        code: interState ? "INTER_STATE_SUPPLY" : "INTRA_STATE_SUPPLY",
        message: interState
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
        "IGST Act, Section 13(10)",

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
  ): PassengerTransportFacts {

    const embarkation =
      context.performanceLocation ??
      context.movementFrom ??
      context.recipientAddress;

    this.assertAddress(
      embarkation,
      "Place where passenger embarks is required for passenger transport services under Section 13(10).",
    );

    return {
      place: embarkation,

      explanation:
        "Under IGST Act Section 13(10), the place of supply of passenger transportation services is the place where the passenger embarks on the conveyance for a continuous journey.",

      traceMessage:
        "Applied Section 13(10): place of supply is the passenger embarkation point.",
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

  private assertAddress(
    address: PlaceOfSupplyAddress | null | undefined,
    message: string,
  ): asserts address is PlaceOfSupplyAddress {
    if (!address?.countryCode) {
      throw new Error(message);
    }
  }
}