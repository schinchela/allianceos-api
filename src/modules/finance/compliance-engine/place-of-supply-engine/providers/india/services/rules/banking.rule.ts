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
  type BankingServiceSubType,
} from "../../../../../shared/constants/serviceSubTypes";

import type {
  DecisionTraceStep,
  ServicesPlaceOfSupplyRuleProvider,
  ServicesRuleDecision,
} from "../shared/types";

interface BankingDecisionFacts {
  place: PlaceOfSupplyAddress;
  branchCode: string;
  branchExplanation: string;
  factMessage: string;
}

export class BankingRule
  implements ServicesPlaceOfSupplyRuleProvider
{
  readonly ruleCode = "BANKING" as const;

  readonly priority = 860;

  applies(
    context: PlaceOfSupplyContext,
  ): boolean {

    return (
      context.supplyType === "SERVICES" &&
      this.getServiceCategory(context) ===
        ServiceCategories.BANKING
    );
  }

  execute(
    context: PlaceOfSupplyContext,
  ): ServicesRuleDecision {

    const facts =
      this.evaluateBankingFacts(context);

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
        code: "BANKING_SERVICE",
        message:
          "Banking or financial service identified.",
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
        code: "SECTION_12_12",
        message:
          "Applied IGST Act Section 12(12).",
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
        "IGST Act, Section 12(12)",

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

  private evaluateBankingFacts(
    context: PlaceOfSupplyContext,
  ): BankingDecisionFacts {

    const subType =
      this.getServiceSubType(context);
          if (this.isAccountBasedBanking(subType)) {
      return this.evaluateAccountBasedBanking(
        context,
        subType,
      );
    }

    if (this.isLoanOrCreditFacility(subType)) {
      return this.evaluateLoanOrCreditFacility(
        context,
        subType,
      );
    }

    if (this.isCardService(subType)) {
      return this.evaluateCardService(
        context,
        subType,
      );
    }

    if (this.isPaymentOrTransferService(subType)) {
      return this.evaluatePaymentOrTransferService(
        context,
        subType,
      );
    }

    if (this.isLockerOrCustodyService(subType)) {
      return this.evaluateLockerOrCustodyService(
        context,
        subType,
      );
    }

    if (this.isInvestmentOrMarketService(subType)) {
      return this.evaluateInvestmentOrMarketService(
        context,
        subType,
      );
    }

    if (this.isCorporateFinancialService(subType)) {
      return this.evaluateCorporateFinancialService(
        context,
        subType,
      );
    }

    return this.evaluateDefaultBankingService(
      context,
      subType,
    );
  }

  private evaluateAccountBasedBanking(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Recipient address/account-holder address is required for account-based banking services.",
    );

    return {
      place,
      branchCode: "BANKING_ACCOUNT_BASED",
      factMessage:
        `Account-based banking service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For account-based banking and financial services, the place of supply is the location of the recipient of services on the records of the supplier.",
    };
  }

  private evaluateLoanOrCreditFacility(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Borrower/customer address is required for loan or credit facility services.",
    );

    return {
      place,
      branchCode: "BANKING_LOAN_CREDIT",
      factMessage:
        `Loan or credit facility service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For loans, overdrafts, cash credit, and similar credit facilities, the place of supply is the customer/borrower location available in the supplier's records.",
    };
  }

  private evaluateCardService(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Card holder billing address is required for card-related banking services.",
    );

    return {
      place,
      branchCode: "BANKING_CARD",
      factMessage:
        `Card-related banking service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For credit card, debit card, and similar card-related banking services, the place of supply is the card holder's billing address or recipient location available in the supplier's records.",
    };
  }

  private evaluatePaymentOrTransferService(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Recipient/customer address is required for payment or fund transfer banking services.",
    );

    return {
      place,
      branchCode: "BANKING_PAYMENT_TRANSFER",
      factMessage:
        `Payment or fund transfer service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For NEFT, RTGS, IMPS, UPI-linked banking, ATM, internet banking, mobile banking, payment gateway, collection, settlement, escrow, or similar payment and transfer services, the place of supply is the recipient location available in the supplier's records.",
    };
  }
    private evaluateLockerOrCustodyService(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.immovablePropertyLocation ??
      context.performanceLocation ??
      context.recipientAddress;

    this.assertAddress(
      place,
      "Locker branch, custody location, or recipient address is required for locker/safe custody services.",
    );

    return {
      place,
      branchCode: "BANKING_LOCKER_CUSTODY",
      factMessage:
        `Locker or safe custody service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For locker, safe custody, and similar location-linked financial services, the place of supply is determined from the branch/location where the facility is provided, or the recipient location available in the supplier's records.",
    };
  }

  private evaluateInvestmentOrMarketService(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Investor/customer address is required for investment, brokerage, forex, or market-linked financial services.",
    );

    return {
      place,
      branchCode: "BANKING_INVESTMENT_MARKET",
      factMessage:
        `Investment or market-linked financial service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For forex, brokerage, mutual fund distribution, portfolio management, treasury, merchant banking, and similar financial services, the place of supply is the recipient/customer location available in the supplier's records.",
    };
  }

  private evaluateCorporateFinancialService(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Corporate customer address is required for corporate banking or enterprise financial services.",
    );

    return {
      place,
      branchCode: "BANKING_CORPORATE_FINANCIAL",
      factMessage:
        `Corporate financial service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For corporate banking, treasury, escrow, payment gateway, settlement, collection, and enterprise financial services, the place of supply is the corporate recipient location available in the supplier's records.",
    };
  }

  private evaluateDefaultBankingService(
    context: PlaceOfSupplyContext,
    subType: BankingServiceSubType | null,
  ): BankingDecisionFacts {

    const place =
      context.recipientAddress ??
      context.supplierAddress;

    this.assertAddress(
      place,
      "Recipient address is required for banking and financial services.",
    );

    return {
      place,
      branchCode: "BANKING_DEFAULT",
      factMessage:
        `Banking or financial service ${subType ?? "GENERAL"} identified.`,
      branchExplanation:
        "For banking and financial services not falling into a more specific branch, the place of supply is the recipient location available in the supplier's records under IGST Act Section 12(12).",
    };
  }
    private isAccountBasedBanking(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.SAVINGS,
      ServiceSubTypes.BANKING.CURRENT,
      ServiceSubTypes.BANKING.INTERNET_BANKING,
      ServiceSubTypes.BANKING.MOBILE_BANKING,
    ].includes(subType as never);
  }

  private isLoanOrCreditFacility(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.CASH_CREDIT,
      ServiceSubTypes.BANKING.OVERDRAFT,
      ServiceSubTypes.BANKING.TERM_LOAN,
      ServiceSubTypes.BANKING.HOME_LOAN,
      ServiceSubTypes.BANKING.VEHICLE_LOAN,
      ServiceSubTypes.BANKING.GOLD_LOAN,
    ].includes(subType as never);
  }

  private isCardService(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.CREDIT_CARD,
      ServiceSubTypes.BANKING.DEBIT_CARD,
    ].includes(subType as never);
  }

  private isPaymentOrTransferService(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.ATM,
      ServiceSubTypes.BANKING.NEFT,
      ServiceSubTypes.BANKING.RTGS,
      ServiceSubTypes.BANKING.IMPS,
      ServiceSubTypes.BANKING.UPI,
      ServiceSubTypes.BANKING.PAYMENT_GATEWAY,
      ServiceSubTypes.BANKING.COLLECTION,
      ServiceSubTypes.BANKING.SETTLEMENT,
      ServiceSubTypes.BANKING.ESCROW,
    ].includes(subType as never);
  }

  private isLockerOrCustodyService(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.LOCKER,
      ServiceSubTypes.BANKING.SAFE_CUSTODY,
    ].includes(subType as never);
  }

  private isInvestmentOrMarketService(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.FOREX,
      ServiceSubTypes.BANKING.BROKERAGE,
      ServiceSubTypes.BANKING.MUTUAL_FUND,
      ServiceSubTypes.BANKING.PORTFOLIO_MANAGEMENT,
      ServiceSubTypes.BANKING.MERCHANT_BANKING,
    ].includes(subType as never);
  }

  private isCorporateFinancialService(
    subType: BankingServiceSubType | null,
  ): boolean {
    return [
      ServiceSubTypes.BANKING.TREASURY,
      ServiceSubTypes.BANKING.ESCROW,
      ServiceSubTypes.BANKING.PAYMENT_GATEWAY,
      ServiceSubTypes.BANKING.COLLECTION,
      ServiceSubTypes.BANKING.SETTLEMENT,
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
  ): BankingServiceSubType | null {
    const value =
      (context as PlaceOfSupplyContext & {
        serviceSubType?: string | null;
      }).serviceSubType ?? null;

    return value as BankingServiceSubType | null;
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