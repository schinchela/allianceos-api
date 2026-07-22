import type {
  IndiaClassificationDataset,
  IndiaClassificationDatasetSystem,
  IndiaClassificationSourceRecord,
} from "../indiaClassificationDataset.types";

export type IndiaClassificationSourceFormat =
  | "CSV"
  | "JSON";

export interface IndiaClassificationColumnMapping {
  code: string;
  description: string;
  shortDescription?: string;
  parentCode?: string;
  hierarchyLevel?: string;
  sectionCode?: string;
  chapterCode?: string;
  headingCode?: string;
  subheadingCode?: string;
  tariffItemCode?: string;
  unitOfQuantityCode?: string;
  keywords?: string;
  sourceSerialNumber?: string;
  sourceNote?: string;
  effectiveFrom?: string;
  effectiveTo?: string;
  active?: string;
}

export interface IndiaClassificationSourceContext {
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
  metadata?: Record<string, unknown> | null;
}

export interface IndiaClassificationSourceParseInput {
  content: string;
  context: IndiaClassificationSourceContext;
  mapping?: IndiaClassificationColumnMapping;
}

export interface IndiaClassificationSourceParseIssue {
  severity: "ERROR" | "WARNING";
  code: string;
  message: string;
  rowNumber?: number;
  field?: string;
  rawValue?: string;
}

export interface IndiaClassificationSourceParseResult {
  valid: boolean;
  sourceRowCount: number;
  acceptedRowCount: number;
  rejectedRowCount: number;
  issues: IndiaClassificationSourceParseIssue[];
  dataset: IndiaClassificationDataset | null;
  rejectedRecords: Array<{
    rowNumber: number;
    raw: Record<string, unknown>;
    issues: IndiaClassificationSourceParseIssue[];
  }>;
}

export interface IndiaClassificationSourceAdapter {
  readonly format: IndiaClassificationSourceFormat;

  parse(
    input: IndiaClassificationSourceParseInput,
  ): IndiaClassificationSourceParseResult;
}

export interface IndiaClassificationJsonEnvelope {
  records:
    | IndiaClassificationSourceRecord[]
    | Record<string, unknown>[];
  metadata?: Record<string, unknown> | null;
}
