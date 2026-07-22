/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * indiaDirectTaxThreshold.provider.ts
 *
 * Package:
 * DTX-031
 */

import type {
  DirectTaxThresholdEvaluationInput,
  DirectTaxThresholdProvider,
  DirectTaxThresholdProviderInfo,
} from "../directTaxThreshold.provider";

import type {
  DirectTaxThresholdResult,
} from "../../../entities";

import {
  indiaDirectTaxLegislativeResolver,
} from "../../../providers/india/resolver";

import {
  thresholdEngine,
} from "../../threshold.bootstrap";

function getTransactionAmount(
  input: DirectTaxThresholdEvaluationInput,
): number {
  return input.input.lines.reduce(
    (total: number, line) =>
      total + line.taxableAmount,
    0,
  );
}

export class IndiaDirectTaxThresholdProvider
  implements DirectTaxThresholdProvider
{
  readonly info: DirectTaxThresholdProviderInfo = {
    providerCode:
      "INDIA_DIRECT_TAX_THRESHOLD_2025",
    providerName:
      "India Direct Tax Threshold Provider",
    countryCode: "IN",
    lawCode: "INDIA_DIRECT_TAX",
    lawVersion: "2025",
    effectiveFrom: "2025-04-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(
    input: DirectTaxThresholdEvaluationInput,
  ): boolean {
    return (
      input.input.context.countryCode === "IN" &&
      input.input.context.lawCode ===
        "INDIA_DIRECT_TAX" &&
      input.input.context.lawVersion ===
        "2025"
    );
  }

  evaluate(
    input: DirectTaxThresholdEvaluationInput,
  ): DirectTaxThresholdResult {
    const transactionAmount =
      getTransactionAmount(input);

    if (!input.classification) {
      return {
        status: "NO_THRESHOLD_CONFIGURED",
        thresholdApplicable: false,
        thresholdExceeded: false,
        thresholdAmount: null,
        transactionAmount,
        aggregateAmount: null,
        currencyCode:
          input.input.currencyCode ?? null,
        reason:
          "No Direct Tax classification was available for threshold determination.",
        metadata: {
          providerCode:
            this.info.providerCode,
          packageCode: "DTX-031",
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
          input.input.taxDirection === "COLLECTION"
            ? "COLLECTION"
            : "WITHHOLDING",
      });

    const thresholdResult =
      thresholdEngine.evaluate(
        legislation,
        {
          amount: transactionAmount,
          aggregateAmount:
            input.input.metadata?.aggregateAmount as
              | number
              | undefined,
          monthlyAmount:
            input.input.metadata?.monthlyAmount as
              | number
              | undefined,
          stampDutyValue:
            input.input.metadata?.stampDutyValue as
              | number
              | undefined,
          currencyCode:
            input.input.currencyCode ?? null,
          metadata:
            input.input.metadata,
        },
      );

    return {
      status: thresholdResult.thresholdSatisfied
        ? "THRESHOLD_EXCEEDED"
        : "THRESHOLD_NOT_EXCEEDED",

      thresholdApplicable:
        thresholdResult.applicable,

      thresholdExceeded:
        thresholdResult.thresholdSatisfied,

      thresholdAmount:
        thresholdResult.thresholdAmount,

      transactionAmount,

      aggregateAmount:
        thresholdResult.evaluatedAmount,

      currencyCode:
        input.input.currencyCode ?? null,

      reason:
        thresholdResult.reason,

      metadata: {
        providerCode:
          this.info.providerCode,
        packageCode: "DTX-031",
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
        thresholdStrategy:
          legislation.threshold.strategy,
        thresholdDescription:
          legislation.threshold.description,
        thresholdResult,
      },
    };
  }
}