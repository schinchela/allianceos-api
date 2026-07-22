import type {
  CreateLegislativeClassificationRateInput,
  LegislativeClassificationRate,
  LegislativeClassificationRateResolutionInput,
  LegislativeClassificationRateResolutionResult,
  LegislativeClassificationRateSearchInput,
  LegislativeClassificationRateSearchResult,
} from "./classificationRate.types";

import type {
  ClassificationRateRepository,
} from "./repositories";

export class ClassificationRateService {
  constructor(
    private readonly repository:
      ClassificationRateRepository,
  ) {}

  async createRate(
    input: CreateLegislativeClassificationRateInput,
  ): Promise<void> {
    await this.repository.createRate(input);
  }

  async createRates(
    inputs: CreateLegislativeClassificationRateInput[],
  ): Promise<void> {
    await this.repository.createRates(inputs);
  }

  async getById(
    id: string,
  ): Promise<LegislativeClassificationRate | null> {
    return this.repository.getRateById(id);
  }

  async search(
    input: LegislativeClassificationRateSearchInput,
  ): Promise<LegislativeClassificationRateSearchResult> {
    return this.repository.search(input);
  }

  async resolve(
    input: LegislativeClassificationRateResolutionInput,
  ): Promise<LegislativeClassificationRateResolutionResult> {
    return this.repository.resolve(input);
  }

  async activateBatch(
    input: {
      importBatchId: string;
      activatedAt: string;
      activatedBy?: string | null;
      supersedeBatchId?: string | null;
      newEffectiveFrom: string;
    },
  ): Promise<void> {
    await this.repository.activateBatch(input);
  }
}
