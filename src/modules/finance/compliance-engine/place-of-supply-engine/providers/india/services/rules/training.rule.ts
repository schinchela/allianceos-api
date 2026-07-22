import type {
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

export class TrainingRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "TRAINING" as const;

  readonly priority = 930;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "TRAINING",
      "PERFORMANCE_APPRAISAL",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const registeredRecipient =
      context.recipient.registrationStatus ===
        "REGISTERED" ||
      context.recipient.registrationStatus ===
        "SEZ";

    const placeState =
      registeredRecipient
        ? (
            context.recipient.stateCode ??
            context.recipientAddress.stateCode ??
            null
          )
        : (
            context.performanceLocation?.stateCode ??
            context.recipientAddress.stateCode ??
            null
          );

    const placeCountry =
      registeredRecipient
        ? (
            context.recipient.countryCode
          )
        : (
            context.performanceLocation?.countryCode ??
            context.recipient.countryCode
          );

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
        code: "TRAINING_SERVICE",
        message:
          "Training or performance appraisal service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_5",
        message:
          registeredRecipient
            ? "Registered recipient rule applied."
            : "Unregistered recipient rule applied.",
      },
    ];

    return {
      matched: true,

      ruleCode: this.ruleCode,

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
        registeredRecipient
          ? "For registered recipients, the place of supply is the recipient's location."
          : "For unregistered recipients, the place of supply is where the services are actually performed.",

      trace,

      sectionReference:
        "IGST Act, Section 12(5)",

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

  private getServiceCategory(
    context: PlaceOfSupplyContext,
  ): string | null {

    return (
      (context as PlaceOfSupplyContext & {
        serviceCategory?: string | null;
      }).serviceCategory ?? null
    );
  }
}