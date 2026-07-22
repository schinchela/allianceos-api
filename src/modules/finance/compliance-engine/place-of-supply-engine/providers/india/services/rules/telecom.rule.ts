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

type TelecomSubType =
  | "FIXED_LINE"
  | "LANDLINE"
  | "LEASED_CIRCUIT"
  | "INTERNET_LEASED_LINE"
  | "BROADBAND"
  | "FIBER"
  | "MPLS"
  | "SD_WAN"
  | "POSTPAID"
  | "PREPAID"
  | "PREPAID_VOUCHER"
  | "E_RECHARGE"
  | "SIM_ACTIVATION"
  | "DTH"
  | "CABLE_TV"
  | "IPTV"
  | "IOT_SIM"
  | "M2M"
  | "ROAMING"
  | "INTERNATIONAL_CALLING"
  | "VALUE_ADDED_SERVICE";

interface TelecomDecisionFacts {
  place: PlaceOfSupplyAddress;
  branchCode: string;
  branchExplanation: string;
  factMessage: string;
}

export class TelecomRule implements ServicesPlaceOfSupplyRuleProvider {
  readonly ruleCode = "TELECOM" as const;

  readonly priority = 870;

  applies(context: PlaceOfSupplyContext): boolean {
    if (context.supplyType !== "SERVICES") {
      return false;
    }

    return this.getServiceCategory(context) === "TELECOM";
  }

  execute(context: PlaceOfSupplyContext): ServicesRuleDecision {
    const facts = this.evaluateTelecomFacts(context);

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
        code: "TELECOM_SERVICE",
        message: "Telecommunication service identified.",
      },
      {
        step: 2,
        type: "FACT",
        code: facts.branchCode,
        message: facts.factMessage,
      },
      {
        step: 3,
        type: "RULE",
        code: "SECTION_12_11",
        message: "Applied IGST Act Section 12(11).",
      },
      {
        step: 4,
        type: "DECISION",
        code: intraState ? "INTRA_STATE_SUPPLY" : "INTER_STATE_SUPPLY",
        message: intraState
          ? "Supplier state and place of supply are the same. CGST and SGST apply."
          : "Supplier state and place of supply differ. IGST applies.",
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
      explanation: facts.branchExplanation,
      trace,
      sectionReference: "IGST Act, Section 12(11)",
      notificationReference: null,
      reverseCharge: false,
      zeroRated: false,
      exportSupply: false,
      importSupply: false,
      sezSupply: context.isSezSupply,
    };
  }
    private evaluateTelecomFacts(
    context: PlaceOfSupplyContext,
  ): TelecomDecisionFacts {
    const subType = this.getServiceSubType(context);

    if (this.isFixedLocationTelecom(subType)) {
      return this.evaluateFixedLocationTelecom(context, subType);
    }

    if (this.isPostpaidTelecom(subType)) {
      return this.evaluatePostpaidTelecom(context, subType);
    }

    if (this.isPrepaidTelecom(subType)) {
      return this.evaluatePrepaidTelecom(context, subType);
    }

    if (this.isBroadcastTelecom(subType)) {
      return this.evaluateBroadcastTelecom(context, subType);
    }

    if (this.isIotOrM2M(subType)) {
      return this.evaluateIotOrM2M(context, subType);
    }

    if (this.isRoamingOrInternational(subType)) {
      return this.evaluateRoamingOrInternational(context, subType);
    }

    return this.evaluateDefaultTelecom(context, subType);
  }

  private evaluateFixedLocationTelecom(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.installationLocation ??
      context.performanceLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Installation/service address is required for fixed-location telecom services.",
    );

    return {
      place,
      branchCode: "TELECOM_FIXED_LOCATION",
      factMessage:
        `Fixed-location telecom service ${subType ?? ""} identified.`,
      branchExplanation:
        "For fixed telecommunication lines, leased circuits, broadband, fiber, MPLS, SD-WAN, or similar fixed-location telecom services, the place of supply is the location where the telecommunication line, leased circuit, internet circuit, cable, dish antenna, or similar service endpoint is installed.",
    };
  }

  private evaluatePostpaidTelecom(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Billing address or recipient address is required for postpaid telecom services.",
    );

    return {
      place,
      branchCode: "TELECOM_POSTPAID",
      factMessage:
        `Postpaid telecom service ${subType ?? ""} identified.`,
      branchExplanation:
        "For postpaid mobile connection and similar account-based telecom services, the place of supply is the billing address of the recipient on the supplier's records.",
    };
  }

  private evaluatePrepaidTelecom(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.supplierAddress ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Supplier selling location or voucher sale location is required for prepaid telecom services.",
    );

    return {
      place,
      branchCode: "TELECOM_PREPAID",
      factMessage:
        `Prepaid telecom service ${subType ?? ""} identified.`,
      branchExplanation:
        "For prepaid telecom services, prepaid vouchers, e-recharge, SIM activation, or similar prepaid instruments, the place of supply is determined based on the location of sale or supplier record relevant to the prepaid instrument.",
    };
  }

  private evaluateBroadcastTelecom(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.installationLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Installation address is required for DTH, cable TV, IPTV, or similar broadcast telecom services.",
    );

    return {
      place,
      branchCode: "TELECOM_BROADCAST",
      factMessage:
        `Broadcast telecom service ${subType ?? ""} identified.`,
      branchExplanation:
        "For DTH, cable TV, IPTV, dish antenna, set-top-box-linked, or similar broadcast telecom services, the place of supply is the address where the receiving equipment or service installation is located.",
    };
  }
    private evaluateIotOrM2M(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.installationLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Device installation address or recipient address is required for IoT/M2M telecom services.",
    );

    return {
      place,
      branchCode: "TELECOM_IOT_M2M",
      factMessage:
        `IoT/M2M telecom service ${subType ?? ""} identified.`,
      branchExplanation:
        "For IoT SIM, M2M connection, GPS tracker SIM, smart meter SIM, POS terminal SIM, CCTV SIM, industrial telemetry, or similar machine-linked telecom services, the place of supply is the service installation/device location where available, otherwise the recipient address on record.",
    };
  }

  private evaluateRoamingOrInternational(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Recipient billing address is required for roaming or international telecom services under Section 12.",
    );

    return {
      place,
      branchCode: "TELECOM_ROAMING_INTERNATIONAL",
      factMessage:
        `Roaming/international telecom service ${subType ?? ""} identified.`,
      branchExplanation:
        "For roaming, international calling, and similar telecom services where Section 12 applies, the place of supply is determined based on the recipient billing address or location available in the supplier's records.",
    };
  }

  private evaluateDefaultTelecom(
    context: PlaceOfSupplyContext,
    subType: TelecomSubType | null,
  ): TelecomDecisionFacts {
    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Recipient address is required for telecom services.",
    );

    return {
      place,
      branchCode: "TELECOM_DEFAULT",
      factMessage:
        `Telecom service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For telecom services not falling into a more specific telecom branch, the place of supply is determined from the recipient address or supplier records in accordance with IGST Act Section 12(11).",
    };
  }

  private isFixedLocationTelecom(
    subType: TelecomSubType | null,
  ): boolean {
    return [
      "FIXED_LINE",
      "LANDLINE",
      "LEASED_CIRCUIT",
      "INTERNET_LEASED_LINE",
      "BROADBAND",
      "FIBER",
      "MPLS",
      "SD_WAN",
    ].includes(subType ?? "");
  }

  private isPostpaidTelecom(
    subType: TelecomSubType | null,
  ): boolean {
    return subType === "POSTPAID";
  }

  private isPrepaidTelecom(
    subType: TelecomSubType | null,
  ): boolean {
    return [
      "PREPAID",
      "PREPAID_VOUCHER",
      "E_RECHARGE",
      "SIM_ACTIVATION",
    ].includes(subType ?? "");
  }

  private isBroadcastTelecom(
    subType: TelecomSubType | null,
  ): boolean {
    return [
      "DTH",
      "CABLE_TV",
      "IPTV",
    ].includes(subType ?? "");
  }

  private isIotOrM2M(
    subType: TelecomSubType | null,
  ): boolean {
    return [
      "IOT_SIM",
      "M2M",
    ].includes(subType ?? "");
  }

  private isRoamingOrInternational(
    subType: TelecomSubType | null,
  ): boolean {
    return [
      "ROAMING",
      "INTERNATIONAL_CALLING",
    ].includes(subType ?? "");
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

  private getServiceSubType(
    context: PlaceOfSupplyContext,
  ): TelecomSubType | null {
    const value =
      (context as PlaceOfSupplyContext & {
        serviceSubType?: string | null;
      }).serviceSubType ?? null;

    return value as TelecomSubType | null;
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