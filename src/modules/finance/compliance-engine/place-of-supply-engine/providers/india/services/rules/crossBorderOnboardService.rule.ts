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

interface OnboardServiceFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderOnboardServiceRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "CROSS_BORDER_ONBOARD_SERVICE" as const;

  readonly priority = 1430;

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
      this.getServiceCategory(context) === ServiceCategories.ONBOARD_SERVICE ||
      context.isOnboardConveyance === true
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
        code: "ONBOARD_SERVICE",
        message: "Cross-border on-board service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_11",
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
        "IGST Act, Section 13(11)",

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
  ): OnboardServiceFacts {

    const firstDeparture =
      context.onboardLocation ??
      context.performanceLocation ??
      context.movementFrom;

    this.assertAddress(
      firstDeparture,
      "First scheduled point of departure is required for on-board services under Section 13(11).",
    );

    return {
      place: firstDeparture,

      explanation:
        "Under IGST Act Section 13(11), the place of supply of services provided on board a conveyance during passenger transportation is the first scheduled point of departure of that conveyance for the journey.",

      traceMessage:
        "Applied Section 13(11): place of supply is the first scheduled point of departure.",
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