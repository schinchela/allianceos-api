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

import {
  ServiceSubTypes,
  type InsuranceServiceSubType,
} from "../../../../../shared/constants/serviceSubTypes";

import type {
  DecisionTraceStep,
  ServicesPlaceOfSupplyRuleProvider,
  ServicesRuleDecision,
} from "../shared/types";

interface InsuranceDecisionFacts {
  place: PlaceOfSupplyAddress;
  branchCode: string;
  branchExplanation: string;
  factMessage: string;
}

export class InsuranceRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "INSURANCE" as const;

  readonly priority = 850;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    return (
      context.supplyType === "SERVICES" &&
      this.getServiceCategory(context) ===
        ServiceCategories.INSURANCE
    );
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const facts =
      this.evaluateInsuranceFacts(context);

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
        code: "INSURANCE_SERVICE",
        message:
          "Insurance service identified.",
      },
      {
        step: 2,
        type: "FACT",
        code: facts.branchCode,
        message:
          facts.factMessage,
      },
      {
        step: 3,
        type: "RULE",
        code: "SECTION_12_13",
        message:
          "Applied IGST Act Section 12(13).",
      },
      {
        step: 4,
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
        facts.branchExplanation,

      trace,

      sectionReference:
        "IGST Act, Section 12(13)",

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

  private evaluateInsuranceFacts(
    context: PlaceOfSupplyContext,
  ): InsuranceDecisionFacts {

    const subType =
      this.getServiceSubType(context);
          if (this.isIndividualInsurance(subType)) {
      return this.evaluateIndividualInsurance(
        context,
        subType,
      );
    }

    if (this.isAssetOrRiskInsurance(subType)) {
      return this.evaluateAssetOrRiskInsurance(
        context,
        subType,
      );
    }

    if (this.isGroupOrCorporateInsurance(subType)) {
      return this.evaluateGroupOrCorporateInsurance(
        context,
        subType,
      );
    }

    if (this.isReinsurance(subType)) {
      return this.evaluateReinsurance(
        context,
        subType,
      );
    }

    if (this.isPolicyLifecycleService(subType)) {
      return this.evaluatePolicyLifecycleService(
        context,
        subType,
      );
    }

    return this.evaluateDefaultInsurance(
      context,
      subType,
    );
  }

  private evaluateIndividualInsurance(
    context: PlaceOfSupplyContext,
    subType: InsuranceServiceSubType | null,
  ): InsuranceDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Policyholder address is required for individual insurance services.",
    );

    return {
      place,
      branchCode: "INSURANCE_INDIVIDUAL",
      factMessage:
        `Individual insurance service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For individual insurance services, the place of supply is the location of the recipient of services available in the supplier's records.",
    };
  }

  private evaluateAssetOrRiskInsurance(
    context: PlaceOfSupplyContext,
    subType: InsuranceServiceSubType | null,
  ): InsuranceDecisionFacts {

    const place =
      context.immovablePropertyLocation ??
      context.performanceLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Risk/property/location address is required for asset or risk-linked insurance services.",
    );

    return {
      place,
      branchCode: "INSURANCE_ASSET_RISK",
      factMessage:
        `Asset or risk-linked insurance service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For asset, property, motor, marine, fire, crop, travel, liability, or risk-linked insurance services, the place of supply is determined from the insured asset/risk location where available, otherwise from the recipient location in the supplier's records.",
    };
  }

  private evaluateGroupOrCorporateInsurance(
    context: PlaceOfSupplyContext,
    subType: InsuranceServiceSubType | null,
  ): InsuranceDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Corporate/group policyholder address is required for group or corporate insurance services.",
    );

    return {
      place,
      branchCode: "INSURANCE_GROUP_CORPORATE",
      factMessage:
        `Group or corporate insurance service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For group, corporate, and employee insurance services, the place of supply is the corporate or group policyholder location available in the supplier's records.",
    };
  }
    private evaluateReinsurance(
    context: PlaceOfSupplyContext,
    subType: InsuranceServiceSubType | null,
  ): InsuranceDecisionFacts {
    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Reinsurer/ceding insurer address is required for reinsurance services.",
    );

    return {
      place,
      branchCode: "INSURANCE_REINSURANCE",
      factMessage:
        `Reinsurance service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For reinsurance services, the place of supply is the recipient insurer's location available in the supplier's records.",
    };
  }

  private evaluatePolicyLifecycleService(
    context: PlaceOfSupplyContext,
    subType: InsuranceServiceSubType | null,
  ): InsuranceDecisionFacts {
    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Policyholder address is required for insurance lifecycle services.",
    );

    return {
      place,
      branchCode: "INSURANCE_POLICY_LIFECYCLE",
      factMessage:
        `Insurance lifecycle service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For insurance renewals, endorsements, and claim-processing services, the place of supply is the policyholder or recipient location available in the supplier's records.",
    };
  }

  private evaluateDefaultInsurance(
    context: PlaceOfSupplyContext,
    subType: InsuranceServiceSubType | null,
  ): InsuranceDecisionFacts {
    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Recipient address is required for insurance services.",
    );

    return {
      place,
      branchCode: "INSURANCE_DEFAULT",
      factMessage:
        `Insurance service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For insurance services not falling into a more specific branch, the place of supply is the recipient location available in the supplier's records under IGST Act Section 12(13).",
    };
  }
    private isIndividualInsurance(
    subType: InsuranceServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.INSURANCE.LIFE,
      ServiceSubTypes.INSURANCE.HEALTH,
      ServiceSubTypes.INSURANCE.TRAVEL,
    ].includes(subType as never);
  }

  private isAssetOrRiskInsurance(
    subType: InsuranceServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.INSURANCE.MOTOR,
      ServiceSubTypes.INSURANCE.FIRE,
      ServiceSubTypes.INSURANCE.MARINE,
      ServiceSubTypes.INSURANCE.CROP,
      ServiceSubTypes.INSURANCE.LIABILITY,
      ServiceSubTypes.INSURANCE.PROFESSIONAL_INDEMNITY,
    ].includes(subType as never);
  }

  private isGroupOrCorporateInsurance(
    subType: InsuranceServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.INSURANCE.GROUP,
      ServiceSubTypes.INSURANCE.CORPORATE,
      ServiceSubTypes.INSURANCE.EMPLOYEE,
    ].includes(subType as never);
  }

  private isReinsurance(
    subType: InsuranceServiceSubType | null,
  ): boolean {
    return subType === ServiceSubTypes.INSURANCE.REINSURANCE;
  }

  private isPolicyLifecycleService(
    subType: InsuranceServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.INSURANCE.CLAIM_PROCESSING,
      ServiceSubTypes.INSURANCE.RENEWAL,
      ServiceSubTypes.INSURANCE.ENDORSEMENT,
    ].includes(subType as never);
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
  ): InsuranceServiceSubType | null {
    const value =
      (context as PlaceOfSupplyContext & {
        serviceSubType?: string | null;
      }).serviceSubType ?? null;

    return value as InsuranceServiceSubType | null;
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