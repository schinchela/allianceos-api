export type LegislativeAssetType =
  | "ACT"
  | "RULE"
  | "NOTIFICATION"
  | "CIRCULAR"
  | "ORDER"
  | "FAQ"
  | "PRESS_RELEASE"
  | "RATE_ENTRY"
  | "EXEMPTION"
  | "CONDITION"
  | "REVERSE_CHARGE_RULE"
  | "HSN"
  | "SAC"
  | "CESS";

export interface LegislativeAsset {

  assetId: string;

  assetCode: string;

  assetName: string;

  assetType: LegislativeAssetType;

  countryCode: string;

  lawCode: string;

  lawVersion: string;

  effectiveFrom: string;

  effectiveTo?: string | null;

  active: boolean;

  metadata: Record<string, unknown>;
}