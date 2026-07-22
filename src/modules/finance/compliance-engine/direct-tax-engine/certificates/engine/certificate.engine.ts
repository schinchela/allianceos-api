import type {
  CertificateValidationResult,
  DirectTaxCertificate,
} from "../entities";

export interface CertificateValidationInput {
  certificate: DirectTaxCertificate;

  transactionDate: string;

  transactionAmount: number;

  paymentNatureCode?: string;

  withholdingCode?: string;

  pan?: string;
}

export class CertificateEngine {
  validate(
    input: CertificateValidationInput,
  ): CertificateValidationResult {
    const certificate = input.certificate;

    if (certificate.status !== "ACTIVE") {
      return {
        valid: false,
        certificate,
        reason: "Certificate is not active.",
      };
    }

    if (
      input.transactionDate <
        certificate.effectiveFrom ||
      input.transactionDate >
        certificate.effectiveTo
    ) {
      return {
        valid: false,
        certificate,
        reason:
          "Transaction date is outside certificate validity period.",
      };
    }

    if (
      input.paymentNatureCode &&
      certificate.paymentNatureCode !==
        input.paymentNatureCode
    ) {
      return {
        valid: false,
        certificate,
        reason:
          "Certificate payment nature does not match transaction payment nature.",
      };
    }

    if (
      input.withholdingCode &&
      certificate.withholdingCode !==
        input.withholdingCode
    ) {
      return {
        valid: false,
        certificate,
        reason:
          "Certificate withholding code does not match transaction withholding code.",
      };
    }

    if (
      input.pan &&
      certificate.pan &&
      certificate.pan !== input.pan
    ) {
      return {
        valid: false,
        certificate,
        reason:
          "Certificate PAN does not match transaction PAN.",
      };
    }

    const remainingLimit =
      certificate.approvedAmountLimit ?? null;

    if (
      remainingLimit !== null &&
      input.transactionAmount > remainingLimit
    ) {
      return {
        valid: false,
        certificate,
        remainingLimit,
        reason:
          "Transaction amount exceeds certificate approved limit.",
      };
    }

    return {
      valid: true,
      certificate,
      effectiveRatePercent:
        certificate.certificateType === "NIL"
          ? 0
          : certificate.approvedRatePercent,
      remainingLimit:
        remainingLimit ?? undefined,
      reason:
        "Certificate is valid for this transaction.",
    };
  }
}

export const certificateEngine =
  new CertificateEngine();