import type {
  ReportingMappingInput,
  ReportingMappingResult,
} from "../entities";

export interface ReportingMappingProviderInfo {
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

export interface ReportingMappingProvider {
  readonly info: ReportingMappingProviderInfo;

  supports(input: ReportingMappingInput): boolean;

  determine(input: ReportingMappingInput): Promise<ReportingMappingResult>;
}