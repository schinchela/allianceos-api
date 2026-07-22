import type {
  ClassificationCatalogueRepository,
  CreateLegislativeClassificationInput,
  LegislativeImportBatch,
} from "../../../classification";

import {
  isIndiaClassificationLeaf,
} from "./indiaClassificationHierarchy";

import {
  IndiaClassificationDatasetValidator,
} from "./indiaClassificationDataset.validator";

import type {
  IndiaClassificationImportInput,
  IndiaClassificationImportResult,
} from "./indiaClassificationDataset.types";

function makeId(
  prefix: string,
): string {
  return `${prefix}_${crypto
    .randomUUID()
    .replace(/-/g, "")}`;
}

function clampChunkSize(
  value: number | undefined,
): number {
  if (!Number.isFinite(value)) {
    return 100;
  }

  return Math.max(
    1,
    Math.min(250, Math.trunc(value as number)),
  );
}

function chunks<T>(
  items: T[],
  size: number,
): T[][] {
  const output: T[][] = [];

  for (
    let index = 0;
    index < items.length;
    index += size
  ) {
    output.push(
      items.slice(index, index + size),
    );
  }

  return output;
}

export class IndiaClassificationDatasetImporter {
  private readonly validator =
    new IndiaClassificationDatasetValidator();

  constructor(
    private readonly repository:
      ClassificationCatalogueRepository,
  ) {}

  preview(
    input: IndiaClassificationImportInput,
  ) {
    return this.validator.validate(
      input.dataset,
    );
  }

  async import(
    input: IndiaClassificationImportInput,
  ): Promise<IndiaClassificationImportResult> {
    const validation =
      this.validator.validate(input.dataset);

    const now = new Date().toISOString();
    const batchId = makeId("flib");

    const validationStatus =
      !validation.valid
        ? "INVALID"
        : validation.warningCount > 0
          ? "VALID_WITH_WARNINGS"
          : "VALID";

    const batch: LegislativeImportBatch = {
      id: batchId,
      providerCode: "INDIA_GST",
      countryCode: "IN",
      lawCode: "INDIA_GST",
      lawVersion:
        input.dataset.lawVersion,
      datasetType:
        input.dataset.classificationSystem,
      sourceAuthority:
        input.dataset.sourceAuthority,
      sourceDocumentName:
        input.dataset.sourceDocumentName,
      sourceDocumentReference:
        input.dataset
          .sourceDocumentReference ??
        null,
      sourceDocumentDate:
        input.dataset.sourceDocumentDate ??
        null,
      sourceVersion:
        input.dataset.sourceVersion,
      sourceUrl:
        input.dataset.sourceUrl ?? null,
      checksumSha256:
        input.dataset.checksumSha256 ??
        null,
      importedRecordCount: 0,
      rejectedRecordCount:
        validation.rejectedRecordCount,
      validationStatus,
      validationReport: {
        datasetId:
          input.dataset.datasetId,
        sourceRecordCount:
          validation.sourceRecordCount,
        acceptedRecordCount:
          validation.acceptedRecordCount,
        rejectedRecordCount:
          validation.rejectedRecordCount,
        warningCount:
          validation.warningCount,
        issues: validation.issues,
      },
      effectiveFrom:
        input.dataset.effectiveFrom,
      effectiveTo:
        input.dataset.effectiveTo ??
        null,
      activatedAt: null,
      supersededByBatchId: null,
      metadata:
        input.dataset.metadata ?? null,
      createdAt: now,
      createdBy:
        input.importedBy ?? null,
      updatedAt: null,
      updatedBy: null,
    };

    await this.repository.createImportBatch(
      batch,
    );

    if (!validation.valid) {
      return {
        batchId,
        datasetId:
          input.dataset.datasetId,
        validationStatus: "INVALID",
        sourceRecordCount:
          validation.sourceRecordCount,
        importedRecordCount: 0,
        rejectedRecordCount:
          validation.rejectedRecordCount,
        warningCount:
          validation.warningCount,
        activated: false,
        issues: validation.issues,
      };
    }

    const idByCode = new Map<string, string>();

    for (const record of validation.records) {
      idByCode.set(
        record.normalizedCode,
        makeId("flc"),
      );
    }

    const rows: CreateLegislativeClassificationInput[] =
      validation.records.map((record) => ({
        id:
          idByCode.get(
            record.normalizedCode,
          ) ?? makeId("flc"),
        importBatchId: batchId,
        providerCode: "INDIA_GST",
        countryCode: "IN",
        lawCode: "INDIA_GST",
        lawVersion:
          input.dataset.lawVersion,
        classificationSystem:
          record.classificationSystem,
        code: record.code,
        hierarchyLevel:
          record.hierarchyLevel,
        parentId: record.parentCode
          ? idByCode.get(
              record.parentCode,
            ) ?? null
          : null,
        parentCode: record.parentCode,
        sectionCode: record.sectionCode,
        chapterCode: record.chapterCode,
        headingCode: record.headingCode,
        subheadingCode:
          record.subheadingCode,
        tariffItemCode:
          record.tariffItemCode,
        shortDescription:
          record.shortDescription,
        description: record.description,
        keywords: record.keywords,
        unitOfQuantityCode:
          record.unitOfQuantityCode,
        isLeaf:
          isIndiaClassificationLeaf(
            record.classificationSystem,
            record.normalizedCode,
          ),
        status:
          input.activate === false ||
          !record.active
            ? "DRAFT"
            : "ACTIVE",
        effectiveFrom:
          record.effectiveFrom,
        effectiveTo:
          record.effectiveTo,
        sourceAuthority:
          input.dataset.sourceAuthority,
        sourceDocumentReference:
          input.dataset
            .sourceDocumentReference ??
          null,
        sourceSerialNumber:
          record.sourceSerialNumber,
        sourceNote: record.sourceNote,
        metadata: {
          ...(record.metadata ?? {}),
          datasetId:
            input.dataset.datasetId,
          sourceIndex:
            record.sourceIndex,
        },
        createdAt: now,
        createdBy:
          input.importedBy ?? null,
      }));

    const chunkSize = clampChunkSize(
      input.chunkSize,
    );

    let importedRecordCount = 0;

    try {
      for (const chunk of chunks(
        rows,
        chunkSize,
      )) {
        await this.repository.createClassifications(
          chunk,
        );

        importedRecordCount +=
          chunk.length;

        await this.repository.updateImportBatch(
          batchId,
          {
            importedRecordCount,
            rejectedRecordCount:
              validation.rejectedRecordCount,
            validationStatus,
            updatedAt:
              new Date().toISOString(),
            updatedBy:
              input.importedBy ?? null,
          },
        );
      }

      const activated =
        input.activate !== false;

      await this.repository.updateImportBatch(
        batchId,
        {
          importedRecordCount,
          rejectedRecordCount:
            validation.rejectedRecordCount,
          validationStatus,
          validationReport: {
            datasetId:
              input.dataset.datasetId,
            sourceRecordCount:
              validation.sourceRecordCount,
            acceptedRecordCount:
              validation.acceptedRecordCount,
            importedRecordCount,
            rejectedRecordCount:
              validation.rejectedRecordCount,
            warningCount:
              validation.warningCount,
            issues: validation.issues,
          },
          activatedAt: activated
            ? new Date().toISOString()
            : null,
          updatedAt:
            new Date().toISOString(),
          updatedBy:
            input.importedBy ?? null,
        },
      );

      return {
        batchId,
        datasetId:
          input.dataset.datasetId,
        validationStatus,
        sourceRecordCount:
          validation.sourceRecordCount,
        importedRecordCount,
        rejectedRecordCount:
          validation.rejectedRecordCount,
        warningCount:
          validation.warningCount,
        activated,
        issues: validation.issues,
      };
    } catch (error) {
      await this.repository.updateImportBatch(
        batchId,
        {
          importedRecordCount,
          rejectedRecordCount:
            validation.rejectedRecordCount +
            (rows.length -
              importedRecordCount),
          validationStatus: "INVALID",
          validationReport: {
            datasetId:
              input.dataset.datasetId,
            sourceRecordCount:
              validation.sourceRecordCount,
            acceptedRecordCount:
              validation.acceptedRecordCount,
            importedRecordCount,
            error:
              error instanceof Error
                ? error.message
                : "Unknown import failure.",
            issues: validation.issues,
          },
          updatedAt:
            new Date().toISOString(),
          updatedBy:
            input.importedBy ?? null,
        },
      );

      throw error;
    }
  }
}
