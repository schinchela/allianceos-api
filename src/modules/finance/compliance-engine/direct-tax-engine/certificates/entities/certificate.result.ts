import type {
  DirectTaxCertificate,
} from "./certificate.types";

export interface CertificateValidationResult {

  valid: boolean;

  certificate?: DirectTaxCertificate;

  effectiveRatePercent?: number;

  remainingLimit?: number;

  reason: string;
}