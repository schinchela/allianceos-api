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

interface GovernmentAdvertisementFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class GovernmentAdvertisementRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "GOVERNMENT_ADVERTISEMENT" as const;

  readonly priority = 840;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    return (
      context.supplyType === "SERVICES" &&
      this.getServiceCategory(context) ===
        ServiceCategories.GOVERNMENT_ADVERTISEMENT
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
        code: "GOVERNMENT_ADVERTISEMENT",
        message:
          "Government advertisement service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_14",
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
        "IGST Act, Section 12(14)",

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
    private evaluate(
    context: PlaceOfSupplyContext,
  ): GovernmentAdvertisementFacts {

    const dissemination =
      this.getDisseminationLocation(context);

    this.assertAddress(
      dissemination,
      "Advertisement dissemination territory is required.",
    );

    return {

      place: dissemination,

      explanation:
        "For advertisement services supplied to the Central Government, State Government, statutory bodies or local authorities, the place of supply is the State or Union Territory in which the advertisement is disseminated in accordance with IGST Act Section 12(14).",

      traceMessage:
        "Advertisement disseminated in the identified State/Union Territory.",
    };
  }

  private getDisseminationLocation(
    context: PlaceOfSupplyContext,
  ): PlaceOfSupplyAddress | null {

    return (
      (
        context as PlaceOfSupplyContext & {
          advertisementDisseminationLocation?:
            PlaceOfSupplyAddress | null;
        }
      ).advertisementDisseminationLocation ??
      context.performanceLocation ??
      context.recipientAddress ??
      null
    );
  }

  private getServiceCategory(
    context: PlaceOfSupplyContext,
  ): string | null {

    return (
      (
        context as PlaceOfSupplyContext & {
          serviceCategory?: string | null;
        }
      ).serviceCategory ??
      null
    );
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