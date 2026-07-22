import type {
  ComplianceAdapterInfo,
  ComplianceCalculationInput,
  ComplianceCalculationResult,
} from "../entities";

export interface ComplianceAdapter {
  readonly info: ComplianceAdapterInfo;

  supports(input: ComplianceCalculationInput): boolean;

  calculate(
    input: ComplianceCalculationInput
  ): Promise<ComplianceCalculationResult>;
}