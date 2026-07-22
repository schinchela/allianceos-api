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

interface MultipleLocationFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderMultipleLocationRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "CROSS_BORDER_MULTIPLE_LOCATION" as const;

  readonly priority = 1400;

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

    return this.hasMultipleLocations(context);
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
        code: "MULTIPLE_LOCATIONS",
        message: "Service performed across multiple locations.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_6_13_7",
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
      taxTypes: determineDomesticTaxTypes(interState),
      explanation: facts.explanation,
      trace,
      sectionReference: "IGST Act, Section 13(6) and Section 13(7)",
      notificationReference: null,
      reverseCharge: context.isReverseCharge,
      zeroRated: context.isExport,
      exportSupply: context.isExport,
      importSupply: context.isImport,
      sezSupply: context.isSezSupply,
    };
  }

  private evaluate(context: PlaceOfSupplyContext): MultipleLocationFacts {
    const taxableTerritoryLocation =
      this.getFirstTaxableTerritoryLocation(context);

    if (taxableTerritoryLocation) {
      return {
        place: taxableTerritoryLocation,
        explanation:
          "Where a cross-border service covered by Sections 13(3), 13(4), or 13(5) is supplied at more than one location including a location in the taxable territory, IGST Act Section 13(6) treats the place of supply as the location in the taxable territory. Where the service is supplied in more than one State or Union Territory, Section 13(7) requires apportionment according to the contract or prescribed basis.",
        traceMessage:
          "Applied Sections 13(6) and 13(7): taxable territory location selected.",
      };
    }

    const firstLocation = this.getLocations(context)[0];

    this.assertAddress(
      firstLocation,
      "At least one service location is required for Sections 13(6) and 13(7).",
    );

    return {
      place: firstLocation,
      explanation:
        "Service is supplied across multiple locations. No taxable territory location was found, so the first available location is retained for place-of-supply determination.",
      traceMessage:
        "Multiple non-taxable territory locations identified.",
    };
  }

  private hasMultipleLocations(context: PlaceOfSupplyContext): boolean {
    return this.getLocations(context).length > 1;
  }

  private getLocations(context: PlaceOfSupplyContext): PlaceOfSupplyAddress[] {
    const locations =
      (context as PlaceOfSupplyContext & {
        serviceLocations?: PlaceOfSupplyAddress[];
      }).serviceLocations ?? [];

    return locations.filter((location) => !!location?.countryCode);
  }

  private getFirstTaxableTerritoryLocation(
    context: PlaceOfSupplyContext,
  ): PlaceOfSupplyAddress | null {
    return (
      this.getLocations(context).find(
        (location) => location.countryCode === "IN",
      ) ?? null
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