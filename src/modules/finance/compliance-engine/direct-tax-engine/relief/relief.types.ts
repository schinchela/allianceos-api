import type {
  CertificateStageOutput,
} from "../pipeline/stages";

export interface ReliefContext {
  lowerCertificateAvailable?: boolean | null;
  lowerCertificateRatePercent?: number | null;
  lowerCertificateNumber?: string | null;

  nilCertificateAvailable?: boolean | null;
  nilCertificateNumber?: string | null;

  certificate?: CertificateStageOutput | null;

  exemptionAvailable?: boolean | null;
  exemptionReason?: string | null;

  treatyAvailable?: boolean | null;
  treatyRatePercent?: number | null;
  treatyCountryCode?: string | null;

  transactionDate?: string | null;

  metadata?: Record<string, unknown>;
}