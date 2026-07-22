export type DirectTaxRateSource =
  | "LEGISLATION"
  | "OVERRIDE"
  | "CERTIFICATE"
  | "MANUAL";

export interface DirectTaxRateDefinition {
  sectionReference: string;

  withholdingCode: string;

  paymentNatureCode: string;

  residentRate: number;

  nonResidentRate: number;

  companyRate?: number | null;

  nonCompanyRate?: number | null;

  effectiveFrom?: string | null;

  effectiveTo?: string | null;

  currencyCode: string;

  metadata?: Record<string, unknown>;
}