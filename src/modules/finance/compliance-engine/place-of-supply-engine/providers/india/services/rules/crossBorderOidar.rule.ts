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

interface OidarFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderOidarRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_OIDAR" as const;

  readonly priority = 1600;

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

    return this.isOidar(context);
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
        code: "OIDAR_SERVICE",
        message:
          "OIDAR service identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_12",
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
        "IGST Act, Section 13(12)",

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
  ): OidarFacts {

    const recipientLocation =
      context.recipientAddress;

    this.assertAddress(
      recipientLocation,
      "Recipient location is required for OIDAR services under Section 13(12).",
    );

    return {

      place: recipientLocation,

      explanation:
        "Under IGST Act Section 13(12), the place of supply of OIDAR services is the location of the recipient of services.",

      traceMessage:
        "Applied Section 13(12): place of supply is recipient location.",
    };
  }
    private isOidar(
    context: PlaceOfSupplyContext,
  ): boolean {
    if (context.isOidar) {
      return true;
    }

    const category = this.getServiceCategory(context);

    return [
      "OIDAR",
      "SAAS",
      "AI_SUBSCRIPTION",
      "CLOUD_HOSTING",
      "VPS",
      "CDN",
      "API_SUBSCRIPTION",
      "ONLINE_DATABASE",
      "ONLINE_RESEARCH",
      "MUSIC_STREAMING",
      "VIDEO_STREAMING",
      "EBOOK_DOWNLOAD",
      "SOFTWARE_DOWNLOAD",
      "MOBILE_APP",
      "APP_STORE",
      "AUTOMATED_E_LEARNING",
      "DIGITAL_GAME",
      "MARKET_DATA_FEED",
      "GIS_DATA",
      "AUTOMATED_REPORT",
      "DIGITAL_CONTENT",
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