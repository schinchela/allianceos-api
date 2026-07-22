import type {
  ClassificationCatalogueRepository,
  LegislativeImportBatch,
} from "../../../classification";

import type {
  ClassificationRateRepository,
  CreateLegislativeClassificationRateInput,
} from "../../../rates";

import {
  IndiaGstRateDatasetValidator,
} from "./indiaGstRateDataset.validator";

import type {
  IndiaGstRateImportInput,
  IndiaGstRateImportResult,
} from "./indiaGstRateDataset.types";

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
  values: T[],
  size: number,
): T[][] {
  const output: T[][] = [];

  for (
    let index = 0;
    index < values.length;
    index += size
  ) {
    output.push(
      values.slice(index, index + size),
    );
  }

  return output;
}

export class IndiaGstRateDatasetImporter {
  private readonly validator =
    new IndiaGstRateDatasetValidator();

  constructor(
    private readonly classificationRepository:
      ClassificationCatalogueRepository,
    private readonly rateRepository:
      ClassificationRateRepository,
  ) {}

  preview(
    input: IndiaGstRateImportInput,
  ) {
    return this.validator.validate(
      input.dataset,
    );
  }

  async import(
    input: IndiaGstRateImportInput,
  ): Promise<IndiaGstRateImportResult> {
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
        "CLASSIFICATION_RATE",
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

    await this.classificationRepository
      .createImportBatch(batch);

    if (!validation.valid) {
      return {
        batchId,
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

    const rows:
      CreateLegislativeClassificationRateInput[] =
      validation.records.map(
        (record) => ({
          id: makeId("flr"),
          importBatchId: batchId,
          providerCode: "INDIA_GST",
          countryCode: "IN",
          lawCode: "INDIA_GST",
          lawVersion:
            input.dataset.lawVersion,
          classificationId:
            record.classificationId ??
            null,
          classificationSystem:
            record.classificationSystem,
          classificationCode:
            record.classificationCode,
          matchScope:
            record.matchScope ??
            "EXACT",
          rateEntryType:
            record.rateEntryType,
          taxability:
            record.taxability,
          totalGstRate:
            record.totalGstRate ?? 0,
          cgstRate:
            record.cgstRate ?? 0,
          sgstRate:
            record.sgstRate ?? 0,
          igstRate:
            record.igstRate ?? 0,
          utgstRate:
            record.utgstRate ?? 0,
          cessRate:
            record.cessRate ?? null,
          cessAmount:
            record.cessAmount ?? null,
          cessUnitCode:
            record.cessUnitCode ?? null,
          cessCalculationBasis:
            record.cessCalculationBasis ??
            null,
          reverseChargeApplicable:
            record.reverseChargeApplicable ??
            false,
          reverseChargeCategory:
            record.reverseChargeCategory ??
            null,
          inputTaxCreditAllowed:
            record.inputTaxCreditAllowed ??
            null,
          scheduleCode:
            record.scheduleCode ?? null,
          scheduleName:
            record.scheduleName ?? null,
          notificationNumber:
            record.notificationNumber,
          notificationDate:
            record.notificationDate ??
            null,
          notificationSerialNumber:
            record.notificationSerialNumber ??
            null,
          notificationEntryDescription:
            record.notificationEntryDescription ??
            null,
          conditionExpression:
            record.conditionExpression ??
            null,
          requiredConditions:
            record.requiredConditions ??
            null,
          excludedConditions:
            record.excludedConditions ??
            null,
          explanation:
            record.explanation ?? null,
          effectiveFrom:
            record.effectiveFrom ??
            input.dataset.effectiveFrom,
          effectiveTo:
            record.effectiveTo ??
            input.dataset.effectiveTo ??
            null,
          status:
            input.activate === true
              ? "ACTIVE"
              : "DRAFT",
          sourceAuthority:
            input.dataset.sourceAuthority,
          sourceDocumentReference:
            input.dataset
              .sourceDocumentReference ??
            null,
          sourceNote:
            record.sourceNote ?? null,
          metadata: {
            ...(record.metadata ?? {}),
            datasetId:
              input.dataset.datasetId,
          },
          createdAt: now,
          createdBy:
            input.importedBy ?? null,
        }),
      );

    const chunkSize = clampChunkSize(
      input.chunkSize,
    );

    let importedRecordCount = 0;

    for (const chunk of chunks(
      rows,
      chunkSize,
    )) {
      await this.rateRepository.createRates(
        chunk,
      );

      importedRecordCount +=
        chunk.length;

      await this.classificationRepository
        .updateImportBatch(batchId, {
          importedRecordCount,
          rejectedRecordCount:
            validation.rejectedRecordCount,
          validationStatus,
          updatedAt:
            new Date().toISOString(),
          updatedBy:
            input.importedBy ?? null,
        });
    }

    const activated =
      input.activate === true;

    await this.classificationRepository
      .updateImportBatch(batchId, {
        importedRecordCount,
        rejectedRecordCount:
          validation.rejectedRecordCount,
        validationStatus,
        activatedAt: activated
          ? new Date().toISOString()
          : null,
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
        updatedAt:
          new Date().toISOString(),
        updatedBy:
          input.importedBy ?? null,
      });

    return {
      batchId,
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
  }
}
