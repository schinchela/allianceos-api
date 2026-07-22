/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTaxRate.provider.ts
 *
 * Package:
 * DTX-032
 */

import type {
  DirectTaxRateEvaluationInput,
  DirectTaxRateProvider,
  DirectTaxRateProviderInfo,
} from "../directTaxRate.provider";

import type {
  DirectTaxRateResult,
} from "../../entities/directTaxRate.types";

import {
  indiaDirectTaxLegislativeResolver,
} from "../../../providers/india/resolver";

import {
  rateEngine,
} from "../../rate.bootstrap";

export class IndiaDirectTaxRateProvider
  implements DirectTaxRateProvider
{
  readonly info: DirectTaxRateProviderInfo = {
    providerCode:
      "INDIA_DIRECT_TAX_RATE_2025",
    providerName:
      "India Direct Tax Rate Provider",
    countryCode: "IN",
    lawCode: "INDIA_DIRECT_TAX",
    lawVersion: "2025",
    effectiveFrom: "2025-04-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(
    input: DirectTaxRateEvaluationInput,
  ): boolean {
    return (
      input.input.context.countryCode === "IN" &&
      input.input.context.lawCode ===
        "INDIA_DIRECT_TAX" &&
      input.input.context.lawVersion ===
        "2025"
    );
  }

  determine(
    input: DirectTaxRateEvaluationInput,
  ): DirectTaxRateResult {
    if (!input.classification) {
      return {
        status: "NO_RATE_CONFIGURED",
        rateApplicable: false,
        ratePercent: null,
        currencyCode:
          input.input.currencyCode ?? null,
        reason:
          "No Direct Tax classification was available for rate determination.",
        metadata: {
          providerCode:
            this.info.providerCode,
          packageCode: "DTX-032",
        },
      };
    }

    const legislation =
      indiaDirectTaxLegislativeResolver.resolve({
        withholdingCode:
          input.classification.withholdingCode,
        paymentNatureCode:
          input.classification.paymentNatureCode,
        taxMechanism:
          input.classification.taxMechanism,
      });

    const rateResult =
      rateEngine.evaluate(
        legislation,
        {
          payerType:
            input.input.metadata?.payerType as
              | string
              | undefined,

          payeeType:
            input.input.metadata?.payeeType as
              | string
              | undefined,

          residency:
            input.input.metadata?.residency as
              | string
              | undefined,

          certificateRatePercent:
            input.input.metadata
              ?.certificateRatePercent as
              | number
              | undefined,

          panAvailable:
            input.input.metadata?.panAvailable as
              | boolean
              | undefined,

          treatyRatePercent:
            input.input.metadata
              ?.treatyRatePercent as
              | number
              | undefined,

          averageRatePercent:
            input.input.metadata
              ?.averageRatePercent as
              | number
              | undefined,

          metadata:
            input.input.metadata,
        },
      );

    return {
      status:
        rateResult.applicable
          ? "RATE_APPLICABLE"
          : "NO_RATE_CONFIGURED",

      rateApplicable:
        rateResult.applicable,

      ratePercent:
        rateResult.ratePercent,

      currencyCode:
        input.input.currencyCode ?? null,

      reason:
        rateResult.reason,

      metadata: {
        providerCode:
          this.info.providerCode,
        packageCode: "DTX-032",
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
        paymentNatureCode:
          legislation.paymentNatureCode,
        taxMechanism:
          legislation.taxMechanism,
        rateStrategy:
          legislation.rate.strategy,
        rateDescription:
          legislation.rate.description,
        rateResult,
      },
    };
  }
}