import type {
  DirectTaxRateSource,
} from "./rate.types";

export interface DirectTaxRateResult {
  resolved: boolean;

  rate: number;

  rateSource: DirectTaxRateSource;

  resident: boolean;

  sectionReference: string;

  withholdingCode: string;

  paymentNatureCode: string;

  effectiveFrom?: string | null;

  effectiveTo?: string | null;

  reason: string;

  metadata?: Record<string, unknown>;
}