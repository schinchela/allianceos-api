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

interface PerformanceFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderPerformanceRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_PERFORMANCE" as const;

  readonly priority = 1100;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    if (
      !(
        context.isImport ||
        context.isExport ||
        context.supplier.countryCode !==
          context.recipient.countryCode
      )
    ) {
      return false;
    }

    return (
      this.isGoodsPerformance(context) ||
      this.isIndividualPerformance(context)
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
        code: "PERFORMANCE_BASED_SERVICE",
        message:
          "Performance-based cross-border service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_3",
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
        "IGST Act, Section 13(3)",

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
  ): PerformanceFacts {

    if (this.isGoodsPerformance(context)) {
      return this.evaluateGoodsPerformance(context);
    }

    if (this.isIndividualPerformance(context)) {
      return this.evaluateIndividualPerformance(context);
    }

    throw new Error(
      "No Section 13(3) performance branch matched.",
    );
  }

  private evaluateGoodsPerformance(
    context: PlaceOfSupplyContext,
  ): PerformanceFacts {

    const place =
      context.performanceLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Performance location is required for Section 13(3)(a).",
    );

    return {
      place,

      explanation:
        "For cross-border services supplied in respect of goods that are physically made available to the supplier, the place of supply is the location where the services are actually performed.",

      traceMessage:
        "Applied Section 13(3)(a): goods physically made available; place of supply is performance location.",
    };
  }

  private evaluateIndividualPerformance(
    context: PlaceOfSupplyContext,
  ): PerformanceFacts {

    const place =
      context.performanceLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Performance location is required for Section 13(3)(b).",
    );

    return {
      place,

      explanation:
        "For cross-border services supplied to an individual requiring the physical presence of the recipient or person acting on behalf of the recipient, the place of supply is the location where the services are actually performed.",

      traceMessage:
        "Applied Section 13(3)(b): individual physical presence required; place of supply is performance location.",
    };
  }
    private isGoodsPerformance(
    context: PlaceOfSupplyContext,
  ): boolean {
    const category = this.getServiceCategory(context);

    return [
      "GOODS_REPAIR",
      "GOODS_TESTING",
      "GOODS_CALIBRATION",
      "GOODS_CERTIFICATION",
      "GOODS_INSPECTION",
      "GOODS_FABRICATION",
      "GOODS_MACHINING",
      "GOODS_HEAT_TREATMENT",
      "GOODS_PAINTING",
      "GOODS_JOB_WORK",
      "LAB_TESTING",
      "EQUIPMENT_SERVICING",
    ].includes(category ?? "");
  }

  private isIndividualPerformance(
    context: PlaceOfSupplyContext,
  ): boolean {
    const category = this.getServiceCategory(context);

    return [
      "INDIVIDUAL_PHYSICAL_SERVICE",
      "MEDICAL_EXAMINATION",
      "COSMETIC_TREATMENT",
      "PHYSIOTHERAPY",
      "PERSONAL_COACHING",
      "BEAUTY_TREATMENT_CROSS_BORDER",
      "HAIR_TREATMENT",
      "CLINICAL_CONSULTATION",
      "PHYSICAL_ASSESSMENT",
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