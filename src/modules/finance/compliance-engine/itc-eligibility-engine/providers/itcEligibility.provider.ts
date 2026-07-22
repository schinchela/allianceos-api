import type {
  ItcEligibilityInput,
  ItcEligibilityResult,
} from "../entities";

export interface ItcEligibilityProviderInfo {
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

export interface ItcEligibilityProvider {
  readonly info: ItcEligibilityProviderInfo;

  supports(input: ItcEligibilityInput): boolean;

  determine(input: ItcEligibilityInput): Promise<ItcEligibilityResult>;
}