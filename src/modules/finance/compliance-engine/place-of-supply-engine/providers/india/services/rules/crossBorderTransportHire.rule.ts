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

interface TransportHireFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderTransportHireRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_TRANSPORT_HIRE" as const;

  readonly priority = 1540;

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

    return this.isShortTermTransportHire(context);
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
        code: "SHORT_TERM_TRANSPORT_HIRE",
        message:
          "Short-term hiring of means of transport identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_8_C",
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
        "IGST Act, Section 13(8)(c)",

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
  ): TransportHireFacts {

    const supplierLocation =
      context.supplierAddress;

    this.assertAddress(
      supplierLocation,
      "Supplier location is required for short-term hiring of means of transport under Section 13(8)(c).",
    );

    return {

      place: supplierLocation,

      explanation:
        "Under IGST Act Section 13(8)(c), the place of supply for short-term hiring of a means of transport, other than aircraft and vessels except yachts, up to one month, is the location of the supplier of services.",

      traceMessage:
        "Applied Section 13(8)(c): place of supply is the supplier's location.",
    };
  }
    private isShortTermTransportHire(
    context: PlaceOfSupplyContext,
  ): boolean {
    const category = this.getServiceCategory(context);

    if (
      ![
        "SHORT_TERM_TRANSPORT_HIRE",
        "CAR_RENTAL",
        "TAXI_HIRE",
        "MOTORCYCLE_HIRE",
        "SCOOTER_HIRE",
        "BICYCLE_HIRE",
        "TRUCK_HIRE",
        "BUS_HIRE",
        "VAN_HIRE",
        "CARAVAN_HIRE",
        "YACHT_HIRE",
      ].includes(category ?? "")
    ) {
      return false;
    }

    if (this.isExcludedTransport(context)) {
      return false;
    }

    return this.getHireDurationDays(context) <= 31;
  }

  private isExcludedTransport(
    context: PlaceOfSupplyContext,
  ): boolean {
    const transportType = this.getTransportType(context);

    return [
      "AIRCRAFT",
      "VESSEL",
      "SHIP",
    ].includes(transportType ?? "");
  }

  private getHireDurationDays(
    context: PlaceOfSupplyContext,
  ): number {
    const value =
      (context as PlaceOfSupplyContext & {
        hireDurationDays?: number | null;
      }).hireDurationDays ?? 0;

    return value;
  }

  private getTransportType(
    context: PlaceOfSupplyContext,
  ): string | null {
    return (
      (context as PlaceOfSupplyContext & {
        transportType?: string | null;
      }).transportType ?? null
    );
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