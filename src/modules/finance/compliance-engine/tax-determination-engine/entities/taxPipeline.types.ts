import type {
  ComplianceCalculationInput,
  ComplianceCalculationResult,
} from "../../entities";

import type {
  PlaceOfSupplyResult,
} from "../../place-of-supply-engine";

import type {
  RateDeterminationResult,
} from "../../rate-determination-engine";

import type {
  ValuationResult,
} from "../../valuation-engine";

import type { ItcEligibilityResult } from "../../itc-eligibility-engine";

import type { EInvoiceResult } from "../../e-invoice-engine";
import type { TransportComplianceResult } from "../../transport-compliance-engine";

import type {
  ReportingMappingResult,
} from "../../reporting-mapping-engine";

import type {
  ReverseChargeResult,
} from "../../reverse-charge-engine";

export type TaxSupplyNature =
  | "INTRA_STATE"
  | "INTER_STATE"
  | "IMPORT"
  | "EXPORT"
  | "ZERO_RATED"
  | "SEZ"
  | "UNKNOWN";

export interface TaxDeterminationStages {

  placeOfSupply?: PlaceOfSupplyResult;

  natureOfSupply?: TaxSupplyNature;

  rate?: RateDeterminationResult;

  valuation?: ValuationResult;

  reverseCharge?: ReverseChargeResult;

  itc?: ItcEligibilityResult;

  calculation?: ComplianceCalculationResult;

  eInvoice?: EInvoiceResult;

  transportCompliance?: TransportComplianceResult;

  reporting?: ReportingMappingResult;
}

export interface TaxDeterminationContext {
  input: ComplianceCalculationInput;

  stages: TaxDeterminationStages;

  metadata: Record<string, unknown>;
}

export interface TaxPipelineStage {
  stageCode: string;
  stageName: string;
  order: number;
}

export interface TaxPipelineExecutionResult {
  context: TaxDeterminationContext;
}