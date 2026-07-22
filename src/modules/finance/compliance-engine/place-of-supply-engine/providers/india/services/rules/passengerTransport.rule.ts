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

export class PassengerTransportRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "PASSENGER_TRANSPORT" as const;

  readonly priority = 890;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "PASSENGER_TRANSPORT",
      "AIR_PASSENGER",
      "RAIL_PASSENGER",
      "ROAD_PASSENGER",
      "BUS",
      "TAXI",
      "METRO",
      "FERRY",
      "CRUISE",
      "INLAND_WATERWAY",
      "MULTIMODAL_PASSENGER",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const registeredRecipient =
      context.recipient.registrationStatus === "REGISTERED" ||
      context.recipient.registrationStatus === "SEZ";

    const embarkation =
      context.performanceLocation ??
      context.recipientAddress;

    if (!embarkation?.countryCode) {
      throw new Error(
        "Passenger embarkation location is required for IGST Act Section 12(9).",
      );
    }

    const placeState =
      registeredRecipient
        ? (
            context.recipient.stateCode ??
            context.recipientAddress.stateCode ??
            null
          )
        : (
            embarkation.stateCode ??
            null
          );

    const placeCountry =
      registeredRecipient
        ? context.recipient.countryCode
        : embarkation.countryCode;

    const intraState =
      determineIntraState(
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
        code: "PASSENGER_TRANSPORT_SERVICE",
        message:
          "Passenger transportation service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_9",
        message:
          registeredRecipient
            ? "Registered recipient rule applied."
            : "Embarkation rule applied for unregistered recipient.",
      },
      {
        step: 3,
        type: "FACT",
        code: "EMBARKATION_LOCATION",
        message:
          `Passenger embarks in ${placeCountry}${placeState ? `-${placeState}` : ""}.`,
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
          ? "For passenger transportation supplied to a registered recipient, the place of supply is the recipient's location."
          : "For passenger transportation supplied to an unregistered recipient, the place of supply is where the passenger embarks on the conveyance for the continuous journey.",

      trace,

      sectionReference:
        "IGST Act, Section 12(9)",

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