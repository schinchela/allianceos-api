export type StatutorySettlementLiabilityStatus =
  | "OPEN"
  | "PARTIALLY_ALLOCATED"
  | "ALLOCATED"
  | "PAID"
  | "CANCELLED"
  | "REVERSED";

export type StatutorySettlementPaymentStatus =
  | "DRAFT"
  | "GENERATED"
  | "SUBMITTED"
  | "PAID"
  | "FAILED"
  | "CANCELLED";

export interface StatutorySettlementTaxonomy {
  countryCode: string;

  regime: string;

  adapterCode: string;

  jurisdictionCode?: string | null;

  metadata?: Record<string, unknown>;
}