import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  RateDeterminationResult,
} from "../entities";

export interface RateDeterminationProviderInfo {
  providerCode: string;
  providerName: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  priority: number;
  enabled: boolean;
}

export interface RateDeterminationProvider {
  readonly info: RateDeterminationProviderInfo;

  supports(input: ComplianceCalculationInput): boolean;

  determine(input: ComplianceCalculationInput): Promise<RateDeterminationResult>;
}