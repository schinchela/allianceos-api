import type {
  CreateLegislativeClassificationInput,
  LegislativeClassification,
  LegislativeClassificationHierarchyResult,
  LegislativeClassificationSearchInput,
  LegislativeClassificationSearchResult,
  LegislativeImportBatch,
} from "./classificationCatalogue.types";

import type {
  ClassificationCatalogueRepository,
  LegislativeImportBatchSearchInput,
  LegislativeImportBatchSearchResult,
  UpdateLegislativeImportBatchInput,
} from "./repositories";

export class ClassificationCatalogueService {
  constructor(
    private readonly repository:
      ClassificationCatalogueRepository,
  ) {}

  async createImportBatch(
    batch: LegislativeImportBatch,
  ): Promise<void> {
    await this.repository.createImportBatch(batch);
  }

  async updateImportBatch(
    id: string,
    input: UpdateLegislativeImportBatchInput,
  ): Promise<void> {
    await this.repository.updateImportBatch(
      id,
      input,
    );
  }

  async getImportBatchById(
    id: string,
  ): Promise<LegislativeImportBatch | null> {
    return this.repository.getImportBatchById(id);
  }

  async searchImportBatches(
    input: LegislativeImportBatchSearchInput,
  ): Promise<LegislativeImportBatchSearchResult> {
    return this.repository.searchImportBatches(
      input,
    );
  }

  async activateImportBatch(
    input: {
      batchId: string;
      activatedAt: string;
      activatedBy?: string | null;
      supersedeBatchId?: string | null;
    },
  ): Promise<void> {
    await this.repository.activateImportBatch(
      input,
    );
  }

  async createClassification(
    input: CreateLegislativeClassificationInput,
  ): Promise<void> {
    await this.repository.createClassification(
      input,
    );
  }

  async createClassifications(
    inputs: CreateLegislativeClassificationInput[],
  ): Promise<void> {
    await this.repository.createClassifications(
      inputs,
    );
  }

  async getById(
    id: string,
  ): Promise<LegislativeClassification | null> {
    return this.repository.getClassificationById(
      id,
    );
  }

  async resolveEffectiveCode(
    input: {
      providerCode: string;
      countryCode: string;
      lawCode: string;
      lawVersion?: string;
      classificationSystem:
        LegislativeClassification["classificationSystem"];
      code: string;
      transactionDate: string;
    },
  ): Promise<LegislativeClassification | null> {
    return this.repository.findEffectiveByCode(
      input,
    );
  }

  async search(
    input: LegislativeClassificationSearchInput,
  ): Promise<LegislativeClassificationSearchResult> {
    return this.repository.search(input);
  }

  async resolveHierarchy(
    input: {
      providerCode: string;
      countryCode: string;
      lawCode: string;
      lawVersion?: string;
      classificationSystem:
        LegislativeClassification["classificationSystem"];
      code: string;
      transactionDate: string;
    },
  ): Promise<LegislativeClassificationHierarchyResult | null> {
    const classification =
      await this.resolveEffectiveCode(input);

    if (!classification) {
      return null;
    }

    const ancestors: LegislativeClassification[] = [];
    const visitedCodes = new Set<string>([
      classification.normalizedCode,
    ]);

    let parentCode = classification.parentCode;
    let depth = 0;

    while (parentCode && depth < 16) {
      const normalizedParentCode =
        parentCode.trim();

      if (
        !normalizedParentCode ||
        visitedCodes.has(normalizedParentCode)
      ) {
        break;
      }

      visitedCodes.add(normalizedParentCode);

      const parent =
        await this.resolveEffectiveCode({
          ...input,
          code: normalizedParentCode,
        });

      if (!parent) {
        break;
      }

      ancestors.push(parent);
      parentCode = parent.parentCode;
      depth += 1;
    }

    ancestors.reverse();

    return {
      classification,
      ancestors,
      breadcrumb: [
        ...ancestors,
        classification,
      ],
    };
  }
}
