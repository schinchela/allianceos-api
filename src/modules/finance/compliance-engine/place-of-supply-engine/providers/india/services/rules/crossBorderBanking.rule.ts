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

interface BankingFacts {
  place: PlaceOfSupplyAddress;
  explanation: string;
  traceMessage: string;
}

export class CrossBorderBankingRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode =
    "CROSS_BORDER_BANKING" as const;

  readonly priority = 1550;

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

    return (
      this.isAccountHolderBanking(context)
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
        code: "BANKING_ACCOUNT_HOLDER",
        message:
          "Cross-border banking service to account holder identified.",
      },
      {
        step: 2,
        type: "RULE",
        code: "SECTION_13_8_A",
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
        "IGST Act, Section 13(8)(a)",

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
  ): BankingFacts {

    const supplierLocation =
      context.supplierAddress;

    this.assertAddress(
      supplierLocation,
      "Supplier location is required for banking services covered by Section 13(8)(a).",
    );

    return {

      place: supplierLocation,

      explanation:
        "Under IGST Act Section 13(8)(a), the place of supply of services supplied by a banking company, financial institution, or NBFC to account holders is the location of the supplier of services.",

      traceMessage:
        "Applied Section 13(8)(a): place of supply is the supplier's location.",
    };
  }
    private isAccountHolderBanking(
    context: PlaceOfSupplyContext,
  ): boolean {
    if (
      (context as PlaceOfSupplyContext & {
        isAccountHolderService?: boolean;
      }).isAccountHolderService === true
    ) {
      return true;
    }

    const category = this.getServiceCategory(context);

    return category === ServiceCategories.BANKING;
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