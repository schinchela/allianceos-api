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

export class EventOrganisationRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "EVENT_ORGANISATION" as const;

  readonly priority = 910;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "EVENT_ORGANISATION",
      "CULTURAL_EVENT_ORGANISATION",
      "ARTISTIC_EVENT_ORGANISATION",
      "SPORTING_EVENT_ORGANISATION",
      "SCIENTIFIC_EVENT_ORGANISATION",
      "EDUCATIONAL_EVENT_ORGANISATION",
      "ENTERTAINMENT_EVENT_ORGANISATION",
      "CONFERENCE_ORGANISATION",
      "EXHIBITION_ORGANISATION",
      "FAIR_ORGANISATION",
      "CELEBRATION_ORGANISATION",
      "EVENT_MANAGEMENT",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const registeredRecipient =
      context.recipient.registrationStatus === "REGISTERED" ||
      context.recipient.registrationStatus === "SEZ";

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
        ? context.recipient.countryCode
        : (
            context.performanceLocation?.countryCode ??
            context.recipient.countryCode
          );

    const intraState = determineIntraState(
      context.supplier.stateCode,
      placeState,
      context.supplier.countryCode,
      placeCountry,
    );

    const interState =
      determineInterState(intraState);

    const trace: DecisionTraceStep[] = [
      {
        step: 1,
        type: "FACT",
        code: "EVENT_ORGANISATION_SERVICE",
        message:
          "Event organisation service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_7",
        message:
          registeredRecipient
            ? "Registered recipient rule applied."
            : "Unregistered recipient rule applied.",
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
        determineDomesticTaxTypes(interState),

      explanation:
        registeredRecipient
          ? "For organisation of events supplied to a registered recipient, the place of supply is the recipient's location."
          : "For organisation of events supplied to an unregistered recipient, the place of supply is where the event is actually held.",

      trace,

      sectionReference:
        "IGST Act, Section 12(7)",

      notificationReference: null,

      reverseCharge: false,

      zeroRated: false,

      exportSupply: false,

      importSupply: false,

      sezSupply: context.isSezSupply,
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