import type {
  ComplianceCalculationInput,
} from "../../../../entities";

import type {
  RateDeterminationResult,
} from "../../../entities";

export interface RateDecisionTraceStep {
  step: number;

  type: "FACT" | "RULE" | "DECISION";

  code: string;

  message: string;
}

export interface IndiaRateRuleDecision
  extends RateDeterminationResult {

  matched: boolean;

  trace: RateDecisionTraceStep[];
}

export interface IndiaRateRuleProvider {

  readonly ruleCode: string;

  readonly priority: number;

  applies(
    input: ComplianceCalculationInput,
  ): boolean;

  determine(
    input: ComplianceCalculationInput,
  ): IndiaRateRuleDecision;
}