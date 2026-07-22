import type {
  ClassificationSystem,
} from "../../../classification";

import type {
  LegislativeClassificationHierarchyLevel,
} from "../../../classification";

export type IndiaClassificationDatasetSystem =
  | Extract<
      ClassificationSystem,
      "HSN" | "SAC"
    >;

export interface IndiaClassificationSourceRecord {
  code: string;
  description: string;
  shortDescription?: string | null;
  parentCode?: string | null;
  hierarchyLevel?: LegislativeClassificationHierarchyLevel;
  sectionCode?: string | null;
  chapterCode?: string | null;
  headingCode?: string | null;
  subheadingCode?: string | null;
  tariffItemCode?: string | null;
  unitOfQuantityCode?: string | null;
  keywords?: string[];
  sourceSerialNumber?: string | null;
  sourceNote?: string | null;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  active?: boolean;
  metadata?: Record<string, unknown> | null;
}

export interface IndiaClassificationDataset {
  datasetId: string;
  classificationSystem:
    IndiaClassificationDatasetSystem;
  sourceAuthority: string;
  sourceDocumentName: string;
  sourceDocumentReference?: string | null;
  sourceDocumentDate?: string | null;
  sourceVersion: string;
  sourceUrl?: string | null;
  checksumSha256?: string | null;
  lawVersion: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  records: IndiaClassificationSourceRecord[];
  metadata?: Record<string, unknown> | null;
}

export type IndiaClassificationValidationSeverity =
  | "ERROR"
  | "WARNING";

export interface IndiaClassificationValidationIssue {
  severity: IndiaClassificationValidationSeverity;
  code: string;
  message: string;
  recordIndex?: number;
  classificationCode?: string;
  field?: string;
}

export interface IndiaClassificationValidatedRecord {
  sourceIndex: number;
  classificationSystem:
    IndiaClassificationDatasetSystem;
  code: string;
  normalizedCode: string;
  description: string;
  shortDescription: string | null;
  hierarchyLevel:
    LegislativeClassificationHierarchyLevel;
  parentCode: string | null;
  sectionCode: string | null;
  chapterCode: string | null;
  headingCode: string | null;
  subheadingCode: string | null;
  tariffItemCode: string | null;
  unitOfQuantityCode: string | null;
  keywords: string[];
  sourceSerialNumber: string | null;
  sourceNote: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  active: boolean;
  metadata: Record<string, unknown> | null;
}

export interface IndiaClassificationValidationResult {
  valid: boolean;
  datasetId: string;
  classificationSystem:
    IndiaClassificationDatasetSystem;
  sourceRecordCount: number;
  acceptedRecordCount: number;
  rejectedRecordCount: number;
  warningCount: number;
  issues: IndiaClassificationValidationIssue[];
  records: IndiaClassificationValidatedRecord[];
}

export interface IndiaClassificationImportInput {
  dataset: IndiaClassificationDataset;
  importedBy?: string | null;
  activate?: boolean;
  chunkSize?: number;
}

export interface IndiaClassificationImportResult {
  batchId: string;
  datasetId: string;
  validationStatus:
    | "VALID"
    | "VALID_WITH_WARNINGS"
    | "INVALID";
  sourceRecordCount: number;
  importedRecordCount: number;
  rejectedRecordCount: number;
  warningCount: number;
  activated: boolean;
  issues: IndiaClassificationValidationIssue[];
}
