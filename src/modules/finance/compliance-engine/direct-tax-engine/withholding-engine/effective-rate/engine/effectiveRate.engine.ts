import type {
  DirectTaxCertificateResolutionResult,
} from "../../certificate-engine";

import type {
  DirectTaxPanResult,
} from "../../pan-engine";

import type {
  DirectTaxRateResult,
} from "../../rate";

import type {
  DirectTaxEffectiveRateComponent,
  DirectTaxEffectiveRateResult,
  DirectTaxEffectiveRateSource,
} from "../entities";

export interface DirectTaxEffectiveRateEngineInput {
  rate: DirectTaxRateResult;

  pan: DirectTaxPanResult;

  certificate: DirectTaxCertificateResolutionResult;

  metadata?: Record<string, unknown>;
}

export class DirectTaxEffectiveRateEngine {
  resolve(
    input: DirectTaxEffectiveRateEngineInput,
  ): DirectTaxEffectiveRateResult {
    const components: DirectTaxEffectiveRateComponent[] = [];

    const statutoryRate =
      input.rate.rate;

    components.push({
      source: "STATUTORY_RATE",
      ratePercent: statutoryRate,
      applied: true,
      reason: input.rate.reason,
      metadata: input.rate.metadata,
    });

    const panAdjustedRate =
      input.pan.higherRateApplicable &&
      input.pan.applicableMinimumRatePercent !== null
        ? Math.max(
            statutoryRate,
            input.pan.applicableMinimumRatePercent,
          )
        : null;

    if (panAdjustedRate !== null) {
      components.push({
        source: input.pan.section206ABApplied
          ? "SPECIFIED_PERSON_HIGHER_RATE"
          : "PAN_HIGHER_RATE",
        ratePercent: panAdjustedRate,
        applied: true,
        reason: input.pan.reason,
        metadata: input.pan.metadata,
      });
    }

    const preCertificateRate =
      panAdjustedRate ?? statutoryRate;

    const certificateRate =
      input.certificate.certificateApplied &&
      input.certificate.effectiveRatePercent !== undefined &&
      input.certificate.effectiveRatePercent !== null
        ? input.certificate.effectiveRatePercent
        : null;

    if (certificateRate !== null) {
      components.push({
        source:
          certificateRate <= 0
            ? "NIL_DEDUCTION_CERTIFICATE"
            : "LOWER_DEDUCTION_CERTIFICATE",
        ratePercent: certificateRate,
        applied: true,
        reason: input.certificate.reason,
        metadata: input.certificate.metadata,
      });
    }

    const effectiveRate =
      certificateRate !== null
        ? certificateRate
        : preCertificateRate;

    const effectiveRateSource: DirectTaxEffectiveRateSource =
      certificateRate !== null
        ? certificateRate <= 0
          ? "NIL_DEDUCTION_CERTIFICATE"
          : "LOWER_DEDUCTION_CERTIFICATE"
        : panAdjustedRate !== null
          ? input.pan.section206ABApplied
            ? "SPECIFIED_PERSON_HIGHER_RATE"
            : "PAN_HIGHER_RATE"
          : "STATUTORY_RATE";

    return {
      resolved: true,
      statutoryRatePercent: statutoryRate,
      panAdjustedRatePercent: panAdjustedRate,
      certificateRatePercent: certificateRate,
      effectiveRatePercent: effectiveRate,
      effectiveRateSource,
      components,
      reason:
        certificateRate !== null
          ? "Effective rate resolved from lower/nil deduction certificate."
          : panAdjustedRate !== null
            ? "Effective rate resolved after PAN/specified person higher-rate rule."
            : "Effective rate resolved from statutory rate.",
      metadata: input.metadata,
    };
  }
}