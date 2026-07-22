export interface LegislativeReference {
  assetId: string;

  parentAssetId?: string;

  referenceType: string;

  referenceCode: string;

  displayText: string;

  url?: string;

  metadata?: Record<string, unknown>;
}