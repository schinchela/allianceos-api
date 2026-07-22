import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  DirectTaxCategory,
  DirectTaxClassification,
  DirectTaxPaymentNatureCode,
} from "../entities";

import {
  indiaDirectTaxLegislativeResolver,
} from "../providers/india/resolver";

import {
  indiaDirectTaxWithholdingCodes,
} from "../providers/india/data";

const directTaxCategories: DirectTaxCategory[] = [
  "PROFESSIONAL_SERVICE",
  "CONTRACT",
  "RENT",
  "INTEREST",
  "COMMISSION",
  "DIVIDEND",
  "SALARY",
  "GOODS_PURCHASE",
  "WINNINGS",
  "PROPERTY_TRANSFER",
  "VIRTUAL_DIGITAL_ASSET",
  "ECOMMERCE",
  "BENEFIT_OR_PERQUISITE",
  "PARTNER_PAYMENT",
  "INVESTMENT_FUND",
  "INSURANCE",
  "CASH_WITHDRAWAL",
  "NON_RESIDENT",
  "FOREIGN_INSTITUTIONAL_INVESTOR",
  "INFRASTRUCTURE_BOND",
  "BUSINESS_TRUST",
  "CAPITAL_GAIN",
  "TCS",
  "SALE_OF_GOODS",
  "REMITTANCE",
  "TOUR_PACKAGE",
  "FOREST_PRODUCE",
  "MINERAL",
  "MOTOR_VEHICLE",
  "UNKNOWN",
];

const paymentNatureCodes: DirectTaxPaymentNatureCode[] =
  indiaDirectTaxWithholdingCodes.map(
    (item) => item.paymentNatureCode,
  );

function metadataString(
  input: ComplianceCalculationInput,
  key: string,
): string | undefined {
  const value = input.metadata?.[key];

  return typeof value === "string"
    ? value
    : undefined;
}

function isDirectTaxCategory(
  value: string,
): value is DirectTaxCategory {
  return directTaxCategories.includes(
    value as DirectTaxCategory,
  );
}

function isPaymentNatureCode(
  value: string,
): value is DirectTaxPaymentNatureCode {
  return paymentNatureCodes.includes(
    value as DirectTaxPaymentNatureCode,
  );
}

export class DirectTaxClassifierService {
  classify(
    input: ComplianceCalculationInput,
  ): DirectTaxClassification {
    const directTaxCategory =
      metadataString(
        input,
        "directTaxCategory",
      );

    const paymentNatureCode =
      metadataString(
        input,
        "paymentNatureCode",
      );

    const withholdingCode =
      metadataString(
        input,
        "withholdingCode",
      );

    if (
      paymentNatureCode &&
      isPaymentNatureCode(paymentNatureCode)
    ) {
      const legislation =
        indiaDirectTaxLegislativeResolver.resolve({
          withholdingCode,
          paymentNatureCode,
          taxMechanism:
            input.taxDirection === "COLLECTION"
              ? "COLLECTION"
              : "WITHHOLDING",
        });

      return {
        category:
          isDirectTaxCategory(directTaxCategory ?? "")
            ? (directTaxCategory as DirectTaxCategory)
            : legislation.category as DirectTaxCategory,

        paymentNatureCode:
          legislation.paymentNatureCode,

        withholdingCode:
          legislation.withholdingCode,

        taxMechanism:
          legislation.taxMechanism,

        confidence: 1,

        source: "INPUT_METADATA",

        reason:
          "Direct Tax classification supplied explicitly through transaction metadata and resolved against the legislative repository.",

        metadata: {
          directTaxCategory:
            directTaxCategory ?? legislation.category,
          paymentNatureCode:
            legislation.paymentNatureCode,
          withholdingCode:
            legislation.withholdingCode,
          challanCode:
            legislation.challanCode,
          sectionReference:
            legislation.sectionReference,
          subSectionReference:
            legislation.subSectionReference,
          legacySectionReference:
            legislation.legacySectionReference,
        },
      };
    }

    return {
      category: "UNKNOWN",
      paymentNatureCode: "UNKNOWN",
      withholdingCode: "UNKNOWN",
      taxMechanism:
        input.taxDirection === "COLLECTION"
          ? "COLLECTION"
          : "WITHHOLDING",
      confidence: 0,
      source: "DEFAULT",
      reason:
        "No Direct Tax payment nature metadata was supplied or the supplied metadata was not recognized.",
      metadata: {
        directTaxCategory:
          directTaxCategory ?? null,
        paymentNatureCode:
          paymentNatureCode ?? null,
        withholdingCode:
          withholdingCode ?? null,
      },
    };
  }
}