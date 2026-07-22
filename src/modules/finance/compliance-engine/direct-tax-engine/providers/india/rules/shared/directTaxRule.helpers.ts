/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxRule.helpers.ts
 *
 * Package:
 * DTX-STABLE
 */

import type {
  ComplianceCalculationInput,
} from "../../../../../entities";

import type {
  ComplianceRule,
} from "../../../../../registry";

import type {
  DirectTaxCategory,
  DirectTaxClassification,
  DirectTaxPaymentNatureCode,
  DirectTaxPipelineContext,
  DirectTaxPipelineTraceEntry,
} from "../../../../entities";

import type {
  DirectTaxExecutableRule,
  DirectTaxRuleResult,
} from "../index";

export interface BuildWithholdingRuleResultParams {
  ruleCode: string;
  ruleName: string;
  ruleFamily: string;
  directTaxCategory: string;
  paymentNatureCode: string;
  classification?: DirectTaxClassification;
  sectionReference: string;
  matchedMessage: string;
  explanation: string[];
  legalBasis: string[];
}

export function buildWithholdingRuleResult(
  params: BuildWithholdingRuleResultParams,
): DirectTaxRuleResult {
  const trace: DirectTaxPipelineTraceEntry[] = [
    {
      stage: "RULE_EVALUATED",
      code: `${params.ruleCode}_MATCHED`,
      message: params.matchedMessage,
      metadata: {
        ruleCode: params.ruleCode,
        ruleName: params.ruleName,
        ruleFamily: params.ruleFamily,
        classification: params.classification ?? null,
        withholdingRequired: true,
        collectionRequired: false,
        rateCalculationEnabled: false,
        thresholdCalculationEnabled: false,
      },
    },
  ];

  return {
    matched: true,
    metadata: {
      ruleCode: params.ruleCode,
      ruleName: params.ruleName,
      ruleFamily: params.ruleFamily,
      directTaxCategory: params.directTaxCategory,
      paymentNatureCode: params.paymentNatureCode,
      classification: params.classification ?? null,
      withholdingRequired: true,
      collectionRequired: false,
      taxNature: "WITHHOLDING",
      sectionReference: params.sectionReference,
      rateCalculationEnabled: false,
      thresholdCalculationEnabled: false,
      amountCalculationEnabled: false,
    },
    explanation: params.explanation,
    legalBasis: params.legalBasis,
    trace,
  };
}

export interface CreateSimpleWithholdingRuleParams {
  ruleCode: string;
  ruleName: string;
  ruleFamily: string;
  category: DirectTaxCategory;
  paymentNatureCode: DirectTaxPaymentNatureCode;
  priority: number;
  packageCode: string;
  sectionReference: string;
  matchedMessage: string;
  explanation: string[];
  legalBasis: string[];
  notes: string;
}

export function createSimpleWithholdingRule(
  params: CreateSimpleWithholdingRuleParams,
): DirectTaxExecutableRule {
  const metadata: ComplianceRule = {
    ruleCode: params.ruleCode,
    ruleName: params.ruleName,
    countryCode: "IN",
    lawCode: "INDIA_DIRECT_TAX",
    lawVersion: "2025",
    domain: "DIRECT_TAX",
    kind: "CALCULATION",
    module: "WITHHOLDING",
    transactionTypes: [
      "PURCHASE",
      "PAYMENT",
      "JOURNAL",
    ],
    effectiveFrom: "2026-04-01",
    effectiveTo: null,
    priority: params.priority,
    enabled: true,
    config: {
      directTaxCategory: params.category,
      paymentNatureCode: params.paymentNatureCode,
      withholdingOutcomeOnly: true,
      rateCalculationEnabled: false,
      thresholdCalculationEnabled: false,
    },
    metadata: {
      packageCode: params.packageCode,
      ruleFamily: params.ruleFamily,
      legislation: "Income-tax Act, 2025",
      sectionReference: params.sectionReference,
      notes: params.notes,
    },
  };

  return {
    metadata,

    applies(
      input: ComplianceCalculationInput,
      pipeline: DirectTaxPipelineContext,
    ): boolean {
      const classification =
        pipeline.classification;

      return (
        input.context.countryCode === "IN" &&
        input.context.lawCode === "INDIA_DIRECT_TAX" &&
        input.context.lawVersion === "2025" &&
        input.domain === "DIRECT_TAX" &&
        input.taxDirection === "WITHHOLDING" &&
        classification?.category === params.category &&
        classification.paymentNatureCode === params.paymentNatureCode
      );
    },

    determine(
      _input: ComplianceCalculationInput,
      pipeline: DirectTaxPipelineContext,
    ): DirectTaxRuleResult {
      return buildWithholdingRuleResult({
        ruleCode: metadata.ruleCode,
        ruleName: metadata.ruleName,
        ruleFamily: params.ruleFamily,
        directTaxCategory: params.category,
        paymentNatureCode: params.paymentNatureCode,
        classification:
          pipeline.classification,
        sectionReference:
          params.sectionReference,
        matchedMessage:
          params.matchedMessage,
        explanation:
          params.explanation,
        legalBasis:
          params.legalBasis,
      });
    },
  };
}