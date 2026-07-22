import type {
  DirectTaxCertificate,
} from "../../../certificates";

import type {
  DirectTaxCertificateResolutionResult,
} from "../entities";

export interface DirectTaxCertificateEngineInput {
  certificate: DirectTaxCertificate | null;

  transactionAmount: number;

  statutoryRatePercent: number;

  transactionDate: string;

  metadata?: Record<string, unknown>;
}

export class DirectTaxCertificateEngine {
  resolve(
    input: DirectTaxCertificateEngineInput,
  ): DirectTaxCertificateResolutionResult {
    const certificate = input.certificate;

    if (!certificate) {
      return {
        resolved: true,
        certificateAvailable: false,
        certificateApplied: false,
        certificateId: null,
        certificateNumber: null,
        effectiveRatePercent: null,
        amountCovered: null,
        remainingCertificateAmount: null,
        adjustment: {
          adjustmentType: "NONE",
          applicableAmount: input.transactionAmount,
          applied: false,
          reason: "No active lower/nil deduction certificate found.",
        },
        reason: "No certificate applicable.",
        metadata: input.metadata,
      };
    }

    if (
      certificate.effectiveFrom >
        input.transactionDate ||
      certificate.effectiveTo <
        input.transactionDate
    ) {
      return {
        resolved: true,
        certificateAvailable: true,
        certificateApplied: false,
        certificateId: certificate.id,
        certificateNumber: certificate.certificateNumber,
        effectiveRatePercent: null,
        amountCovered: null,
        remainingCertificateAmount:
          certificate.approvedAmountLimit ?? null,
        adjustment: {
          adjustmentType: "EXPIRED",
          certificateId: certificate.id,
          certificateNumber: certificate.certificateNumber,
          certificateRatePercent:
            certificate.approvedRatePercent ?? null,
          certificateAmountLimit:
            certificate.approvedAmountLimit ?? null,
          remainingAmount:
            certificate.approvedAmountLimit ?? null,
          applicableAmount: input.transactionAmount,
          applied: false,
          reason: "Certificate is not effective for the transaction date.",
        },
        reason: "Certificate not effective for transaction date.",
        metadata: input.metadata,
      };
    }

    if (
      certificate.approvedAmountLimit !== undefined &&
      certificate.approvedAmountLimit !== null &&
      certificate.approvedAmountLimit <= 0
    ) {
      return {
        resolved: true,
        certificateAvailable: true,
        certificateApplied: false,
        certificateId: certificate.id,
        certificateNumber: certificate.certificateNumber,
        effectiveRatePercent: null,
        amountCovered: null,
        remainingCertificateAmount: 0,
        adjustment: {
          adjustmentType: "AMOUNT_LIMIT_EXHAUSTED",
          certificateId: certificate.id,
          certificateNumber: certificate.certificateNumber,
          certificateRatePercent:
            certificate.approvedRatePercent ?? null,
          certificateAmountLimit:
            certificate.approvedAmountLimit ?? null,
          remainingAmount: 0,
          applicableAmount: input.transactionAmount,
          applied: false,
          reason: "Certificate amount limit is exhausted.",
        },
        reason: "Certificate amount limit exhausted.",
        metadata: input.metadata,
      };
    }

    const approvedRate =
      certificate.approvedRatePercent ?? 0;

    const amountCovered =
      certificate.approvedAmountLimit === undefined ||
      certificate.approvedAmountLimit === null
        ? input.transactionAmount
        : Math.min(
            input.transactionAmount,
            certificate.approvedAmountLimit,
          );

    const adjustmentType =
      approvedRate <= 0
        ? "NIL_RATE"
        : approvedRate < input.statutoryRatePercent
          ? "LOWER_RATE"
          : "NOT_APPLICABLE";

    const applied =
      adjustmentType === "NIL_RATE" ||
      adjustmentType === "LOWER_RATE";

    return {
      resolved: true,
      certificateAvailable: true,
      certificateApplied: applied,
      certificateId: certificate.id,
      certificateNumber: certificate.certificateNumber,
      effectiveRatePercent:
        applied
          ? approvedRate
          : null,
      amountCovered,
      remainingCertificateAmount:
        certificate.approvedAmountLimit ?? null,
      adjustment: {
        adjustmentType,
        certificateId: certificate.id,
        certificateNumber: certificate.certificateNumber,
        certificateRatePercent:
          certificate.approvedRatePercent ?? null,
        certificateAmountLimit:
          certificate.approvedAmountLimit ?? null,
        remainingAmount:
          certificate.approvedAmountLimit ?? null,
        applicableAmount: amountCovered,
        effectiveRatePercent:
          applied
            ? approvedRate
            : null,
        applied,
        reason:
          applied
            ? "Lower/nil deduction certificate applied."
            : "Certificate rate is not lower than statutory rate.",
      },
      reason:
        applied
          ? "Certificate adjustment applied."
          : "Certificate found but no beneficial rate adjustment applied.",
      metadata: input.metadata,
    };
  }
}