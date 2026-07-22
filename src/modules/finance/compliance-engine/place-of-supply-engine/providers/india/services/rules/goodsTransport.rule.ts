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

export class GoodsTransportRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "GOODS_TRANSPORT" as const;

  readonly priority = 900;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    if (context.supplyType !== "SERVICES") {
      return false;
    }

    const category = this.getServiceCategory(context);

    return [
      "GOODS_TRANSPORT",
      "ROAD_TRANSPORT",
      "RAIL_TRANSPORT",
      "AIR_CARGO",
      "SEA_CARGO",
      "MULTIMODAL_TRANSPORT",
      "COURIER",
      "LOGISTICS",
      "FREIGHT_FORWARDING",
      "GTA",
    ].includes(category ?? "");
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const registeredRecipient =
      context.recipient.registrationStatus === "REGISTERED" ||
      context.recipient.registrationStatus === "SEZ";

    const destination =
      context.movementTo ??
      context.recipientAddress;

    if (!destination?.countryCode) {
      throw new Error(
        "Goods destination is required for IGST Act Section 12(8).",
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
            destination.stateCode ??
            null
          );

    const placeCountry =
      registeredRecipient
        ? context.recipient.countryCode
        : destination.countryCode;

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
        code: "GOODS_TRANSPORT_SERVICE",
        message:
          "Transportation of goods service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_12_8",
        message:
          registeredRecipient
            ? "Registered recipient rule applied."
            : "Unregistered recipient rule applied.",
      },
      {
        step: 3,
        type: "FACT",
        code: "DESTINATION",
        message:
          `Goods destination ${placeCountry}${placeState ? `-${placeState}` : ""}.`,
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
          ? "For transportation of goods supplied to a registered recipient, the place of supply is the recipient's location."
          : "For transportation of goods supplied to an unregistered recipient, the place of supply is the location where the goods are handed over for transportation.",

      trace,

      sectionReference:
        "IGST Act, Section 12(8)",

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