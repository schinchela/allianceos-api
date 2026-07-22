/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxPipeline.engine.ts
 *
 * Package:
 * DTX-043
 */

import type {
  ComplianceCalculationInput,
} from "../../entities";

import {
  calculationEngine,
  type DirectTaxCalculationResult,
} from "../calculation";

import {
  DirectTaxClassifierService,
} from "../classification";

import type {
  DirectTaxProviderInfo,
  DirectTaxResult,
  DirectTaxThresholdResult,
  DirectTaxProviderContext,
} from "../entities";

import type {
  DirectTaxPipelineContext,
  DirectTaxPipelineTraceEntry,
} from "../entities";

import {
  effectiveRateEngine,
} from "../effective-rate";

import {
  eligibilityEngine,
} from "../eligibility";

import {
  higherRateEngine,
} from "../higher-rate";

import {
  indiaDirectTaxLegislativeResolver,
} from "../providers/india/resolver";

import {
  DirectTaxRateService,
  type DirectTaxRateResult,
} from "../rate";

import {
  reliefEngine,
} from "../relief";

import {
  generateDirectTaxPostingInstruction,
} from "./adapters/directTaxPosting.adapter";

import {
  DirectTaxThresholdService,
} from "../threshold";

import {
  IndiaDirectTaxMappingProvider,
} from "../mapping";

import {
  computeDirectTaxWithholding,
} from "./adapters/withholdingComputation.adapter";

import {
  CertificatePipelineStage,
} from "./stages";

export class DirectTaxPipelineEngine {
  
  private readonly classifier =
    new DirectTaxClassifierService();

  private readonly thresholdService =
    new DirectTaxThresholdService();

  private readonly rateService =
    new DirectTaxRateService();
  private readonly mappingProvider =
  new IndiaDirectTaxMappingProvider();

private readonly certificateStage =
  new CertificatePipelineStage();
    

  async determine(
    input: ComplianceCalculationInput,
    providerInfo: DirectTaxProviderInfo,
    context: DirectTaxProviderContext,
): Promise<DirectTaxResult> {
    const pipelineContext: DirectTaxPipelineContext = {
      trace: [],
      metadata: {},
      explanation: [],
      legalBasis: [],
    };
    const mappedInput =
  await this.mappingProvider.map(
    input,
    context,
  );

pipelineContext.metadata.mapping =
  mappedInput.metadata?.directTaxMappingResult;

this.addTrace(pipelineContext, {
  stage: "MAPPING_COMPLETED",
  code: "DIRECT_TAX_MAPPING_COMPLETED",
  message:
    "Direct Tax mapping completed for the transaction.",
  metadata: {
    mapping:
      mappedInput.metadata?.directTaxMappingResult,
  },
});

    this.addTrace(pipelineContext, {
      stage: "CLASSIFICATION_STARTED",
      code: "DIRECT_TAX_CLASSIFICATION_STARTED",
      message:
        "Direct Tax classification started for the transaction.",
      metadata: {
        transactionType: input.transactionType,
        taxDirection: input.taxDirection,
      },
    });

    const classification =
      this.classifier.classify(mappedInput);

    pipelineContext.classification =
      classification;

    pipelineContext.metadata.classification =
      classification;

    this.addTrace(pipelineContext, {
      stage: "CLASSIFICATION_COMPLETED",
      code: "DIRECT_TAX_CLASSIFICATION_COMPLETED",
      message:
        "Direct Tax classification completed for the transaction.",
      metadata: {
        category: classification.category,
        paymentNatureCode:
          classification.paymentNatureCode,
        withholdingCode:
          classification.withholdingCode,
        taxMechanism:
          classification.taxMechanism,
        confidence: classification.confidence,
        source: classification.source,
      },
    });

    let legislation;

try {
  legislation =
    indiaDirectTaxLegislativeResolver.resolve({
      withholdingCode:
        classification.withholdingCode,
      paymentNatureCode:
        classification.paymentNatureCode,
      taxMechanism:
        classification.taxMechanism,
    });
} catch (error) {
  this.addTrace(pipelineContext, {
    stage: "LEGISLATION_RESOLVED",
    code: "DIRECT_TAX_LEGISLATION_NOT_RESOLVED",
    message:
      "No Direct Tax legislative definition could be resolved for this transaction.",
    metadata: {
      withholdingCode:
        classification.withholdingCode,
      paymentNatureCode:
        classification.paymentNatureCode,
      taxMechanism:
        classification.taxMechanism,
      error:
        error instanceof Error
          ? error.message
          : "Unknown legislative resolver error.",
    },
  });

  return {
    decisionCode: "NO_APPLICABLE_DIRECT_TAX_RULE",
    applicable: false,
    taxNature: classification.taxMechanism,
    withholdingRequired: false,
    collectionRequired: false,
    providerCode: providerInfo.providerCode,
    countryCode: providerInfo.countryCode,
    lawCode: providerInfo.lawCode,
    lawVersion: providerInfo.lawVersion,
    classification,
    threshold: {
      status: "THRESHOLD_NOT_APPLICABLE",
      thresholdApplicable: false,
      thresholdExceeded: false,
      thresholdAmount: null,
      transactionAmount: 0,
      aggregateAmount: null,
      currencyCode: input.currencyCode ?? null,
      reason:
        "Threshold evaluation skipped because no Direct Tax legislative definition was resolved.",
      metadata: {},
    },
    rate: {
      status: "RATE_NOT_APPLICABLE",
      rateApplicable: false,
      ratePercent: null,
      currencyCode: input.currencyCode ?? null,
      reason:
        "Rate determination skipped because no Direct Tax legislative definition was resolved.",
      metadata: {},
    },
    calculation: {
      status: "CALCULATION_NOT_APPLICABLE",
      calculationApplicable: false,
      taxableAmount: 0,
      ratePercent: null,
      taxAmount: 0,
      currencyCode: input.currencyCode ?? null,
      reason:
        "Direct Tax calculation skipped because no Direct Tax legislative definition was resolved.",
      metadata: {},
    },
    metadata: {
      ...pipelineContext.metadata,
      explanation:
        pipelineContext.explanation,
      legalBasis:
        pipelineContext.legalBasis,
      trace:
        pipelineContext.trace,
      packageCode: "DTX-043",
      skipped: true,
      reason: "NO_DIRECT_TAX_LEGISLATIVE_DEFINITION",
    },
  };
}

    pipelineContext.legislation =
      legislation;

    pipelineContext.metadata.legislation =
      legislation;

    this.addTrace(pipelineContext, {
      stage: "LEGISLATION_RESOLVED",
      code: "DIRECT_TAX_LEGISLATION_RESOLVED",
      message:
        "Direct Tax legislative definition resolved.",
      metadata: {
        withholdingCode:
          legislation.withholdingCode,
        paymentNatureCode:
          legislation.paymentNatureCode,
        challanCode:
          legislation.challanCode,
        sectionReference:
          legislation.sectionReference,
        legacySectionReference:
          legislation.legacySectionReference,
        taxMechanism:
          legislation.taxMechanism,
      },
    });

    const eligibility =
      eligibilityEngine.evaluate(
        legislation,
        {
          taxDirection:
            classification.taxMechanism,
          payerType:
            input.metadata?.payerType as
              | string
              | undefined,
          payeeType:
            input.metadata?.payeeType as
              | string
              | undefined,
          residency:
            input.metadata?.residency as
              | "RESIDENT"
              | "NON_RESIDENT"
              | "BOTH"
              | undefined,
          panAvailable:
            input.metadata?.panAvailable as
              | boolean
              | undefined,
          tanAvailable:
            input.metadata?.tanAvailable as
              | boolean
              | undefined,
          certificateAvailable:
            input.metadata
              ?.certificateAvailable as
              | boolean
              | undefined,
          exemptionAvailable:
            input.metadata
              ?.exemptionAvailable as
              | boolean
              | undefined,
          metadata:
            input.metadata,
        },
      );

    pipelineContext.eligibility =
      eligibility;

    pipelineContext.metadata.eligibility =
      eligibility;

    this.addTrace(pipelineContext, {
      stage: "ELIGIBILITY_EVALUATED",
      code: "DIRECT_TAX_ELIGIBILITY_COMPLETED",
      message:
        "Direct Tax eligibility evaluation completed.",
      metadata: {
        status: eligibility.status,
        eligible: eligibility.eligible,
        reason: eligibility.reason,
      },
    });

    const transactionAmount =
      input.lines.reduce(
        (total, line) =>
          total + line.taxableAmount,
        0,
      );

    const threshold: DirectTaxThresholdResult =
      eligibility.eligible
        ? this.thresholdService.evaluate(
            input,
            classification,
          )
        : {
            status: "THRESHOLD_NOT_APPLICABLE",
            thresholdApplicable: false,
            thresholdExceeded: false,
            thresholdAmount: null,
            transactionAmount,
            aggregateAmount: null,
            currencyCode:
              input.currencyCode ?? null,
            reason:
              "Threshold evaluation skipped because eligibility conditions were not satisfied.",
            metadata: {
              eligibility,
            },
          };

    pipelineContext.metadata.threshold =
      threshold;

    this.addTrace(pipelineContext, {
      stage: "THRESHOLD_EVALUATED",
      code: "DIRECT_TAX_THRESHOLD_COMPLETED",
      message:
        "Direct Tax threshold evaluation completed.",
      metadata: {
        status: threshold.status,
        thresholdApplicable:
          threshold.thresholdApplicable,
        thresholdExceeded:
          threshold.thresholdExceeded,
        thresholdAmount:
          threshold.thresholdAmount,
      },
    });

    const certificate =
  await this.certificateStage.execute(
    {
      input: mappedInput,
      classification,
      threshold,
    },
    context,
  );

pipelineContext.metadata.certificate =
  certificate;

this.addTrace(pipelineContext, {
  stage: "CERTIFICATE_EVALUATED",
  code: "DIRECT_TAX_CERTIFICATE_COMPLETED",
  message:
    "Direct Tax certificate evaluation completed.",
  metadata: {
    certificateEvaluated:
      certificate.certificateEvaluated,
    certificateApplicable:
      certificate.certificateApplicable,
    reason:
      certificate.reason,
  },
});

    const rate: DirectTaxRateResult =
      eligibility.eligible
        ? this.rateService.determine(
            input,
            classification,
            threshold,
          )
        : {
            status: "RATE_NOT_APPLICABLE",
            rateApplicable: false,
            ratePercent: null,
            currencyCode:
              input.currencyCode ?? null,
            reason:
              "Rate determination skipped because eligibility conditions were not satisfied.",
            metadata: {
              eligibility,
            },
          };

    pipelineContext.metadata.rate =
      rate;

    this.addTrace(pipelineContext, {
      stage: "RATE_DETERMINED",
      code: "DIRECT_TAX_RATE_COMPLETED",
      message:
        "Direct Tax rate determination completed.",
      metadata: {
        status: rate.status,
        rateApplicable:
          rate.rateApplicable,
        ratePercent:
          rate.ratePercent,
      },
    });

    const relief =
      reliefEngine.evaluate(
        legislation,
        {
          certificate,
          lowerCertificateAvailable:
            mappedInput.metadata
              ?.lowerCertificateAvailable as
              | boolean
              | undefined,
          lowerCertificateRatePercent:
            mappedInput.metadata
              ?.lowerCertificateRatePercent as
              | number
              | undefined,
          lowerCertificateNumber:
            mappedInput.metadata
              ?.lowerCertificateNumber as
              | string
              | undefined,
          nilCertificateAvailable:
            mappedInput.metadata
              ?.nilCertificateAvailable as
              | boolean
              | undefined,
          nilCertificateNumber:
            mappedInput.metadata
              ?.nilCertificateNumber as
              | string
              | undefined,
          exemptionAvailable:
            mappedInput.metadata
              ?.exemptionAvailable as
              | boolean
              | undefined,
          exemptionReason:
            mappedInput.metadata
              ?.exemptionReason as
              | string
              | undefined,
          treatyAvailable:
            mappedInput.metadata
              ?.treatyAvailable as
              | boolean
              | undefined,
          treatyRatePercent:
            mappedInput.metadata
              ?.treatyRatePercent as
              | number
              | undefined,
          treatyCountryCode:
            mappedInput.metadata
              ?.treatyCountryCode as
              | string
              | undefined,
          transactionDate:
            mappedInput.context.transactionDate,
          metadata:
            mappedInput.metadata,
        },
      );

    pipelineContext.relief =
      relief;

    pipelineContext.metadata.relief =
      relief;

    this.addTrace(pipelineContext, {
      stage: "RELIEF_EVALUATED",
      code: "DIRECT_TAX_RELIEF_COMPLETED",
      message:
        "Direct Tax relief evaluation completed.",
      metadata: {
        status: relief.status,
        reliefApplicable:
          relief.reliefApplicable,
        adjustedRatePercent:
          relief.adjustedRatePercent,
      },
    });

    const higherRate =
      higherRateEngine.evaluate(
        legislation,
        {
          baseRatePercent:
            rate.ratePercent ?? null,
          reliefRatePercent:
            relief.adjustedRatePercent ?? null,
          panAvailable:
            input.metadata?.panAvailable as
              | boolean
              | undefined,
          specifiedPerson:
            input.metadata?.specifiedPerson as
              | boolean
              | undefined,
          metadata:
            input.metadata,
        },
      );

    pipelineContext.higherRate =
      higherRate;

    pipelineContext.metadata.higherRate =
      higherRate;

    this.addTrace(pipelineContext, {
      stage: "HIGHER_RATE_EVALUATED",
      code: "DIRECT_TAX_HIGHER_RATE_COMPLETED",
      message:
        "Direct Tax higher-rate evaluation completed.",
      metadata: {
        status: higherRate.status,
        higherRateApplicable:
          higherRate.higherRateApplicable,
        effectiveRatePercent:
          higherRate.effectiveRatePercent,
      },
    });

    const effectiveRate =
      effectiveRateEngine.determine({
        rate,
        relief,
        higherRate,
        metadata:
          input.metadata,
      });

    pipelineContext.effectiveRate =
      effectiveRate;

    pipelineContext.metadata.effectiveRate =
      effectiveRate;

    this.addTrace(pipelineContext, {
      stage: "EFFECTIVE_RATE_DETERMINED",
      code: "DIRECT_TAX_EFFECTIVE_RATE_COMPLETED",
      message:
        "Direct Tax effective rate determined.",
      metadata: {
        status:
          effectiveRate.status,
        effectiveRateApplicable:
          effectiveRate.effectiveRateApplicable,
        effectiveRatePercent:
          effectiveRate.effectiveRatePercent,
        baseRatePercent:
          effectiveRate.baseRatePercent,
        reliefRatePercent:
          effectiveRate.reliefRatePercent,
        higherRatePercent:
          effectiveRate.higherRatePercent,
      },
    });
const withholdingComputation =
  await computeDirectTaxWithholding({
    input: mappedInput,
    classification,
    legislation:
  legislation as unknown as Record<string, unknown>,
    context,
  });

pipelineContext.metadata.withholdingComputation =
  withholdingComputation;

this.addTrace(pipelineContext, {
  stage: "CALCULATION_COMPLETED",
  code: "DIRECT_TAX_WITHHOLDING_COMPUTATION_COMPLETED",
  message:
    "DTX-060 withholding computation completed.",
  metadata: {
    applicable:
      withholdingComputation?.applicable,
    taxAmount:
      withholdingComputation?.calculation
        ?.roundedTaxAmount,
    effectiveRate:
      withholdingComputation?.effectiveRate
        ?.effectiveRatePercent,
  },
});
    const thresholdPassed =
      eligibility.eligible &&
      (
        !threshold.thresholdApplicable ||
        threshold.thresholdExceeded
      );

    const effectiveRatePassed =
      eligibility.eligible &&
      effectiveRate.effectiveRateApplicable &&
      effectiveRate.effectiveRatePercent !== null;

    const applicable =
      eligibility.eligible &&
      thresholdPassed &&
      effectiveRatePassed;

    const thresholdResult =
      threshold.metadata?.thresholdResult;

    const taxableAmount =
      applicable &&
      thresholdResult &&
      typeof thresholdResult === "object" &&
      "taxableAmount" in thresholdResult &&
      typeof thresholdResult.taxableAmount === "number"
        ? thresholdResult.taxableAmount
        : applicable
          ? transactionAmount
          : 0;

    const calculated =
      calculationEngine.calculate({
        taxableAmount,
        effectiveRatePercent:
          applicable
            ? effectiveRate.effectiveRatePercent
            : null,
        currencyCode:
          input.currencyCode ?? null,
        metadata: {
          eligibility,
          threshold,
          rate,
          relief,
          higherRate,
          effectiveRate,
        },
      });

    const calculation: DirectTaxCalculationResult = {
      status:
        calculated.status === "CALCULATED"
          ? "CALCULATED"
          : "CALCULATION_NOT_APPLICABLE",
      calculationApplicable:
        calculated.calculationApplicable,
      taxableAmount:
        calculated.taxableAmount,
      ratePercent:
        calculated.effectiveRatePercent,
      taxAmount:
        calculated.taxAmount,
      currencyCode:
        calculated.currencyCode,
      reason:
        calculated.reason,
      metadata: {
        ...(calculated.metadata ?? {}),
        eligibility,
        thresholdPassed,
        effectiveRatePassed,
        thresholdStatus:
          threshold.status,
        rateStatus:
          rate.status,
        reliefStatus:
          relief.status,
        higherRateStatus:
          higherRate.status,
        effectiveRateStatus:
          effectiveRate.status,
      },
    };

    pipelineContext.metadata.calculation =
      calculation;

    this.addTrace(pipelineContext, {
      stage: "CALCULATION_COMPLETED",
      code: "DIRECT_TAX_CALCULATION_COMPLETED",
      message:
        "Direct Tax amount calculation completed.",
      metadata: {
        status:
          calculation.status,
        taxableAmount:
          calculation.taxableAmount,
        taxAmount:
          calculation.taxAmount,
        ratePercent:
          calculation.ratePercent,
      },
    });
const finalThreshold: DirectTaxThresholdResult =
  withholdingComputation
    ? {
        status: withholdingComputation.threshold.thresholdCrossed
          ? "THRESHOLD_EXCEEDED"
          : "THRESHOLD_NOT_EXCEEDED",
        thresholdApplicable:
          withholdingComputation.threshold.applicable,
        thresholdExceeded:
          withholdingComputation.threshold.thresholdCrossed,
        thresholdAmount:
          withholdingComputation.threshold.thresholdAmount,
        transactionAmount:
          withholdingComputation.threshold.currentTransactionAmount,
        aggregateAmount:
          withholdingComputation.threshold.aggregateAmount,
        currencyCode:
          withholdingComputation.threshold.currencyCode,
        reason:
          withholdingComputation.threshold.reason,
        metadata: {
          originalThreshold: threshold,
          dtx060Threshold:
            withholdingComputation.threshold,
        },
      }
    : threshold;

const finalRate: DirectTaxRateResult =
  withholdingComputation
    ? {
        status:
          withholdingComputation.effectiveRate.effectiveRatePercent > 0
            ? "RATE_APPLICABLE"
            : "RATE_NOT_APPLICABLE",
        rateApplicable:
          withholdingComputation.effectiveRate.effectiveRatePercent > 0,
        ratePercent:
          withholdingComputation.effectiveRate.effectiveRatePercent,
        currencyCode:
          withholdingComputation.currencyCode,
        reason:
          withholdingComputation.effectiveRate.reason,
        metadata: {
          originalRate: rate,
          dtx060Rate: withholdingComputation.rate,
          dtx060EffectiveRate:
            withholdingComputation.effectiveRate,
        },
      }
    : rate;

const finalCalculation: DirectTaxCalculationResult =
  withholdingComputation
    ? {
        status:
          withholdingComputation.calculation.roundedTaxAmount > 0
            ? "CALCULATED"
            : "CALCULATION_NOT_APPLICABLE",
        calculationApplicable:
          withholdingComputation.calculation.roundedTaxAmount > 0,
        taxableAmount:
          withholdingComputation.calculation.taxableAmount,
        ratePercent:
          withholdingComputation.calculation.ratePercent,
        taxAmount:
          withholdingComputation.calculation.roundedTaxAmount,
        currencyCode:
          withholdingComputation.calculation.currencyCode,
        reason:
          withholdingComputation.reason,
        metadata: {
          originalCalculation: calculation,
          dtx060Calculation:
            withholdingComputation.calculation,
        },
      }
    : calculation;

const finalApplicable =
  withholdingComputation
    ? withholdingComputation.applicable
    : applicable;

    const postingInstruction =
  generateDirectTaxPostingInstruction({
    input: mappedInput,
    classification,
    withholdingComputation,
    legislation:
      legislation as unknown as Record<string, unknown>,
  });

pipelineContext.metadata.postingInstruction =
  postingInstruction;

this.addTrace(pipelineContext, {
  stage: "CALCULATION_COMPLETED",
  code: "DIRECT_TAX_POSTING_INSTRUCTION_GENERATED",
  message:
    "Direct Tax posting instruction generated.",
  metadata: {
    generated:
      postingInstruction.generated,
    applicable:
      postingInstruction.applicable,
    lineCount:
      postingInstruction.instruction?.lines.length ?? 0,
    reason:
      postingInstruction.reason,
  },
});
    return {
      decisionCode: finalApplicable
        ? "DIRECT_TAX_APPLICABLE"
        : "NO_APPLICABLE_DIRECT_TAX_RULE",

      applicable: finalApplicable,

      taxNature:
        classification.taxMechanism,

      withholdingRequired:
  finalApplicable &&
  classification.taxMechanism === "WITHHOLDING",

collectionRequired:
  finalApplicable &&
  classification.taxMechanism === "COLLECTION",

      providerCode:
        providerInfo.providerCode,

      countryCode:
        providerInfo.countryCode,

      lawCode:
        providerInfo.lawCode,

      lawVersion:
        providerInfo.lawVersion,

      classification,

      threshold: finalThreshold,
rate: finalRate,
calculation: finalCalculation,

      metadata: {
        ...pipelineContext.metadata,
        withholdingComputation,
        explanation:
          pipelineContext.explanation,
          postingInstruction,
        legalBasis:
          pipelineContext.legalBasis,
        trace:
          pipelineContext.trace,
        packageCode: "DTX-043",
      },
    };

    
  }

  private addTrace(
    context: DirectTaxPipelineContext,
    entry: DirectTaxPipelineTraceEntry,
  ): void {
    context.trace.push(entry);
  }
}

export const directTaxPipelineEngine =
  new DirectTaxPipelineEngine();