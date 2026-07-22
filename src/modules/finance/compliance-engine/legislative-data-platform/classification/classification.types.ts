export type ClassificationSystem =
  | "HSN"
  | "SAC"
  | "CUSTOMS_TARIFF"
  | "SERVICE_ACCOUNTING_CODE";

export interface ClassificationResolutionRequest {
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  classificationSystem: ClassificationSystem;
  code?: string | null;
  description?: string | null;
  transactionDate?: string | null;
}

export interface ClassificationResolutionResult {
  matched: boolean;
  classificationSystem: ClassificationSystem;
  code: string | null;
  description: string | null;
  confidence: number;
  source: string;
  explanation: string;
  metadata: Record<string, unknown>;
}