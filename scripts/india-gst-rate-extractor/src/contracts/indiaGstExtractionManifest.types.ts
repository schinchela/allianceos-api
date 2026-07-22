import type {
  IndiaGstJsonValue,
  IndiaGstNotificationType,
  IndiaGstSourceTier,
  IndiaGstSourceVerificationStatus,
} from "./indiaGstStatutorySourceRecord.types.js";

export const INDIA_GST_PROCESSING_STAGES = [
  "REGISTERED",
  "TEXT_EXTRACTED",
  "SOURCE_ROWS_EXTRACTED",
  "CANONICAL_VALIDATED",
  "NORMALIZED",
  "NORMALIZED_VALIDATED",
  "PREVIEWED",
  "IMPORTED_DRAFT",
  "ACTIVATED",
] as const;

export type IndiaGstProcessingStage =
  (typeof INDIA_GST_PROCESSING_STAGES)[number];

export interface IndiaGstGeneratedArtifact {
  artifactType:
    | "PAGE_TEXT"
    | "CANONICAL_DATASET"
    | "NORMALIZED_DATASET"
    | "VALIDATION_REPORT"
    | "MANUAL_REVIEW_REPORT"
    | "BACKEND_PREVIEW"
    | "BACKEND_IMPORT_REPORT";
  filePath: string;
  checksumSha256?: string;
  generatedAt: string;
}

export interface IndiaGstExtractionManifest {
  schemaVersion: "1.0.0";
  manifestId: string;
  sourceFile: string;
  sourceFileChecksumSha256: string;
  sourceAuthority: string;
  sourceTier: IndiaGstSourceTier;
  verificationStatus: IndiaGstSourceVerificationStatus;
  notificationNumber: string;
  notificationDate: string;
  notificationType: IndiaGstNotificationType;
  effectiveFrom: string;
  effectiveTo?: string;
  processingStage: IndiaGstProcessingStage;
  generatedArtifacts: IndiaGstGeneratedArtifact[];
  errorCount: number;
  warningCount: number;
  manualReviewCount: number;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, IndiaGstJsonValue>;
}
