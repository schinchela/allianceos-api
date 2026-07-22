import type {
  CreateLegislativeClassificationRateInput,
  LegislativeClassificationRate,
  LegislativeClassificationRateResolutionInput,
  LegislativeClassificationRateResolutionResult,
  LegislativeClassificationRateSearchInput,
  LegislativeClassificationRateSearchResult,
} from "../classificationRate.types";

export interface ClassificationRateRepository {
  createRate(
    input: CreateLegislativeClassificationRateInput,
  ): Promise<void>;

  createRates(
    inputs: CreateLegislativeClassificationRateInput[],
  ): Promise<void>;

  getRateById(
    id: string,
  ): Promise<LegislativeClassificationRate | null>;

  search(
    input: LegislativeClassificationRateSearchInput,
  ): Promise<LegislativeClassificationRateSearchResult>;

  resolve(
    input: LegislativeClassificationRateResolutionInput,
  ): Promise<LegislativeClassificationRateResolutionResult>;

  activateBatch(
    input: {
      importBatchId: string;
      activatedAt: string;
      activatedBy?: string | null;
      supersedeBatchId?: string | null;
      newEffectiveFrom: string;
    },
  ): Promise<void>;
}
