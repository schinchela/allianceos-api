export interface BankDetectionInput {
  fileName: string;
  contentText?: string | null;
  countryCode?: string | null;
  format?: string | null;
  metadata?: Record<string, unknown> | null;
}

export interface BankDetectionCandidate {
  countryCode: string;
  bankCode: string;
  confidence: number;
  reasons: string[];
}

export interface BankDetectionResult {
  detected: boolean;
  countryCode: string | null;
  bankCode: string | null;
  confidence: number;
  reasons: string[];
  candidates: BankDetectionCandidate[];
}