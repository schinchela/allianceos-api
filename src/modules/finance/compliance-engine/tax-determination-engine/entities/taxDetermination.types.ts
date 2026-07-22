import type {
  ComplianceDecision,
  ComplianceCalculationResult,
} from "../../entities";

import type {
  PlaceOfSupplyResult,
} from "../../place-of-supply-engine";

import type {
  TaxSupplyNature,
} from "./taxPipeline.types";
import type { RateDeterminationResult } from "../../rate-determination-engine";

import type {
  ValuationResult,
} from "../../valuation-engine";
import type { ItcEligibilityResult } from "../../itc-eligibility-engine";

import type {
  ReportingMappingResult,
} from "../../reporting-mapping-engine";

import type { EInvoiceResult } from "../../e-invoice-engine";
import type { TransportComplianceResult } from "../../transport-compliance-engine";

import type {
  ReverseChargeResult,
} from "../../reverse-charge-engine";

export interface TaxDeterminationResult {
  placeOfSupply: PlaceOfSupplyResult;

  natureOfSupply?: TaxSupplyNature;
  
  rate: RateDeterminationResult;

  valuation: ValuationResult;

  reverseCharge: ReverseChargeResult;
  
  itc: ItcEligibilityResult;

  reporting: ReportingMappingResult;
  
  eInvoice: EInvoiceResult;

  transportCompliance: TransportComplianceResult;

  calculation: ComplianceCalculationResult;
}

export type TaxDeterminationDecision =
  ComplianceDecision<TaxDeterminationResult>;