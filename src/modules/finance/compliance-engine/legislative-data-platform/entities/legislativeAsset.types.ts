export type LegislativeAssetType =
  | "COUNTRY"
  | "LAW"
  | "LAW_VERSION"
  | "COUNTRY_PACK"
  | "NOTIFICATION"
  | "CIRCULAR"
  | "SECTION"
  | "RULE"
  | "SCHEDULE"
  | "HSN"
  | "SAC"
  | "RATE"
  | "EXEMPTION"
  | "ITC_RULE"
  | "RETURN_MAPPING"
  | "DECISION_GRAPH"
  | "STATE_CODE"
  | "TAX_CODE"
  | "OTHER";

export interface LegislativeAsset {
  assetId: string;

  assetType: LegislativeAssetType;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  assetCode: string;

  assetName: string;

  version: string;

  effectiveFrom: string;

  effectiveTo?: string | null;

  enabled: boolean;

  metadata: Record<string, unknown>;
}