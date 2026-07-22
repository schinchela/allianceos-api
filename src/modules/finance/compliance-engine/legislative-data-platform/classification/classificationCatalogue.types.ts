import type {
  ClassificationSystem,
} from "./classification.types";

export type LegislativeClassificationHierarchyLevel =
  | "SECTION"
  | "CHAPTER"
  | "HEADING"
  | "SUBHEADING"
  | "TARIFF_ITEM"
  | "GROUP"
  | "CLASS"
  | "SUBCLASS"
  | "CODE";

export type LegislativeClassificationStatus =
  | "DRAFT"
  | "ACTIVE"
  | "INACTIVE"
  | "SUPERSEDED"
  | "WITHDRAWN";

export type LegislativeDatasetType =
  | "HSN"
  | "SAC"
  | "CLASSIFICATION_RATE"
  | "NOTIFICATION"
  | "OTHER";

export type LegislativeImportValidationStatus =
  | "PENDING"
  | "VALIDATING"
  | "VALID"
  | "VALID_WITH_WARNINGS"
  | "INVALID"
  | "SUPERSEDED";

export interface LegislativeImportBatch {
  id: string;
  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  datasetType: LegislativeDatasetType;
  sourceAuthority: string;
  sourceDocumentName: string;
  sourceDocumentReference: string | null;
  sourceDocumentDate: string | null;
  sourceVersion: string;
  sourceUrl: string | null;
  checksumSha256: string | null;
  importedRecordCount: number;
  rejectedRecordCount: number;
  validationStatus: LegislativeImportValidationStatus;
  validationReport: Record<string, unknown> | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  activatedAt: string | null;
  supersededByBatchId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface LegislativeClassification {
  id: string;
  importBatchId: string;
  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  classificationSystem: ClassificationSystem;
  code: string;
  normalizedCode: string;
  codeLength: number;
  hierarchyLevel: LegislativeClassificationHierarchyLevel;
  parentId: string | null;
  parentCode: string | null;
  sectionCode: string | null;
  chapterCode: string | null;
  headingCode: string | null;
  subheadingCode: string | null;
  tariffItemCode: string | null;
  shortDescription: string | null;
  description: string;
  searchText: string;
  keywords: string[];
  unitOfQuantityCode: string | null;
  isLeaf: boolean;
  status: LegislativeClassificationStatus;
  effectiveFrom: string;
  effectiveTo: string | null;
  sourceAuthority: string;
  sourceDocumentReference: string | null;
  sourceSerialNumber: string | null;
  sourceNote: string | null;
  replacesClassificationId: string | null;
  replacedByClassificationId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string | null;
  updatedBy: string | null;
}

export interface LegislativeClassificationSearchInput {
  providerCode?: string;
  countryCode: string;
  lawCode: string;
  lawVersion?: string;
  classificationSystem?: ClassificationSystem;
  query?: string;
  codePrefix?: string;
  parentId?: string;
  parentCode?: string;
  hierarchyLevel?: LegislativeClassificationHierarchyLevel;
  transactionDate?: string;
  activeOnly?: boolean;
  leafOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface LegislativeClassificationSearchResult {
  items: LegislativeClassification[];
  total: number;
  limit: number;
  offset: number;
}

export interface LegislativeClassificationHierarchyResult {
  classification: LegislativeClassification;
  ancestors: LegislativeClassification[];
  breadcrumb: LegislativeClassification[];
}

export interface CreateLegislativeClassificationInput {
  id: string;
  importBatchId: string;
  providerCode: string;
  countryCode: string;
  lawCode: string;
  lawVersion: string;
  classificationSystem: ClassificationSystem;
  code: string;
  hierarchyLevel: LegislativeClassificationHierarchyLevel;
  parentId?: string | null;
  parentCode?: string | null;
  sectionCode?: string | null;
  chapterCode?: string | null;
  headingCode?: string | null;
  subheadingCode?: string | null;
  tariffItemCode?: string | null;
  shortDescription?: string | null;
  description: string;
  keywords?: string[];
  unitOfQuantityCode?: string | null;
  isLeaf?: boolean;
  status?: LegislativeClassificationStatus;
  effectiveFrom: string;
  effectiveTo?: string | null;
  sourceAuthority: string;
  sourceDocumentReference?: string | null;
  sourceSerialNumber?: string | null;
  sourceNote?: string | null;
  replacesClassificationId?: string | null;
  replacedByClassificationId?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  createdBy?: string | null;
  updatedAt?: string | null;
  updatedBy?: string | null;
}
