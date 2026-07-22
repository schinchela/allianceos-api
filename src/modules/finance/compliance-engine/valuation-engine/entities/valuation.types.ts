import type { ComplianceDecision } from "../../entities";

export type ValuationAdjustmentType =
  | "ADD_FREIGHT"
  | "ADD_INSURANCE"
  | "ADD_PACKING"
  | "ADD_INCIDENTAL_EXPENSE"
  | "ADD_SUBSIDY"
  | "ADD_INTEREST_OR_PENALTY"
  | "LESS_PRE_SUPPLY_DISCOUNT"
  | "LESS_POST_SUPPLY_DISCOUNT"
  | "OTHER_ADDITION"
  | "OTHER_DEDUCTION";

  export interface ValuationTraceStep {
  step: number;
  type: "FACT" | "RULE" | "DECISION";
  code: string;
  message: string;
}

export interface ValuationAdjustment {
  adjustmentType: ValuationAdjustmentType;
  description: string;
  amount: number;
  includedInTaxableValue: boolean;
  legalReference?: string | null;
}

export interface ValuationInput {
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  transactionDate: string;
  baseAmount: number;
  adjustments?: ValuationAdjustment[];
  metadata?: Record<string, unknown>;
}

export interface ValuationResult {
  valuationCode: string;
  valuationName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  baseAmount: number;
  additions: ValuationAdjustment[];
  deductions: ValuationAdjustment[];
  taxableValue: number;
  sectionReference?: string | null;
  explanation: string;
  metadata: Record<string, unknown>;
  trace: ValuationTraceStep[];
}

export type ValuationDecision = ComplianceDecision<ValuationResult>;