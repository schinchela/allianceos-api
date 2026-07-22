import type {
  CreateLegislativeClassificationInput,
  LegislativeClassification,
  LegislativeClassificationSearchInput,
  LegislativeClassificationSearchResult,
  LegislativeImportBatch,
  LegislativeImportValidationStatus,
} from "../classificationCatalogue.types";

export interface UpdateLegislativeImportBatchInput {
  importedRecordCount?: number;
  rejectedRecordCount?: number;
  validationStatus?: LegislativeImportValidationStatus;
  validationReport?: Record<string, unknown> | null;
  activatedAt?: string | null;
  supersededByBatchId?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
}

export interface LegislativeImportBatchSearchInput {
  providerCode?: string;
  countryCode?: string;
  lawCode?: string;
  lawVersion?: string;
  datasetType?: LegislativeImportBatch["datasetType"];
  validationStatus?: LegislativeImportValidationStatus;
  limit?: number;
  offset?: number;
}

export interface LegislativeImportBatchSearchResult {
  items: LegislativeImportBatch[];
  total: number;
  limit: number;
  offset: number;
}

export interface ClassificationCatalogueRepository {
  createImportBatch(
    batch: LegislativeImportBatch,
  ): Promise<void>;

  updateImportBatch(
    id: string,
    input: UpdateLegislativeImportBatchInput,
  ): Promise<void>;

  getImportBatchById(
    id: string,
  ): Promise<LegislativeImportBatch | null>;

  searchImportBatches(
    input: LegislativeImportBatchSearchInput,
  ): Promise<LegislativeImportBatchSearchResult>;

  activateImportBatch(
    input: {
      batchId: string;
      activatedAt: string;
      activatedBy?: string | null;
      supersedeBatchId?: string | null;
    },
  ): Promise<void>;

  createClassification(
    input: CreateLegislativeClassificationInput,
  ): Promise<void>;

  createClassifications(
    inputs: CreateLegislativeClassificationInput[],
  ): Promise<void>;

  getClassificationById(
    id: string,
  ): Promise<LegislativeClassification | null>;

  findEffectiveByCode(
    input: {
      providerCode: string;
      countryCode: string;
      lawCode: string;
      lawVersion?: string;
      classificationSystem: LegislativeClassification["classificationSystem"];
      code: string;
      transactionDate: string;
    },
  ): Promise<LegislativeClassification | null>;

  search(
    input: LegislativeClassificationSearchInput,
  ): Promise<LegislativeClassificationSearchResult>;
}
