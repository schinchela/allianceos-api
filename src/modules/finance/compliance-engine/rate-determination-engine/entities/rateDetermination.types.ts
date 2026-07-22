import type {
  ComplianceDecision,
} from "../../entities";

export interface RateSource {
  notificationAssetId: string;

  notificationNumber: string;

  schedule?: string;

  serialNumber?: string;

  effectiveFrom: string;

  effectiveTo?: string | null;
}

export interface TaxRateBreakup {
  cgstRate: number;

  sgstRate: number;

  igstRate: number;

  utgstRate: number;

  cessRate: number;
}

export interface RateDeterminationResult {
  rateCode: string;

  rateName: string;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  gstRate: number;

  breakup: TaxRateBreakup;

  source: RateSource;

  exemption: boolean;

  reverseChargeApplicable: boolean;

  compositionApplicable: boolean;

  metadata: Record<string, unknown>;
}

export type RateDeterminationDecision =
  ComplianceDecision<RateDeterminationResult>;