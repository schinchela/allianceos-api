import type {
  ValuationInput,
  ValuationResult,
} from "../entities";

export interface ValuationProviderInfo {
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

export interface ValuationProvider {
  readonly info: ValuationProviderInfo;

  supports(input: ValuationInput): boolean;

  determine(input: ValuationInput): Promise<ValuationResult>;
}