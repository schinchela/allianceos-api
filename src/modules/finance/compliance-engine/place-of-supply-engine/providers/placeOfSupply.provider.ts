import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../entities";

export interface PlaceOfSupplyProviderInfo {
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

export interface PlaceOfSupplyProvider {
  readonly info: PlaceOfSupplyProviderInfo;

  supports(
    context: PlaceOfSupplyContext,
  ): boolean;

  determine(
    context: PlaceOfSupplyContext,
  ): Promise<PlaceOfSupplyResult>;
}