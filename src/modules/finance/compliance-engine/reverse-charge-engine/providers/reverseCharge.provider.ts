import type {
  ReverseChargeInput,
  ReverseChargeResult,
} from "../entities";

export interface ReverseChargeProviderInfo {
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

export interface ReverseChargeProvider {
  readonly info: ReverseChargeProviderInfo;

  supports(
    input: ReverseChargeInput,
  ): boolean;

  determine(
    input: ReverseChargeInput,
  ): Promise<ReverseChargeResult>;
}