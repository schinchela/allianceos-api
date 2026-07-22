import type {
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import { writeJson } from "../shared/files.js";

export interface ManualReviewReport {
  datasetId: string;
  generatedAt: string;
  count: number;
  records: Array<{
    sourceRecordId: string;
    sourcePage: number;
    notificationSerialNumber: string;
    rawClassificationExpression: string;
    notificationEntryDescription: string;
    reasons: string[];
    rawSourceText: string;
  }>;
}

export async function writeManualReviewReport(
  filePath: string,
  dataset: IndiaGstStatutorySourceDataset,
): Promise<void> {
  const records = dataset.records
    .filter(
      (record) =>
        record.extraction
          .manualReviewRequired,
    )
    .map((record) => ({
      sourceRecordId: record.sourceRecordId,
      sourcePage:
        record.sourceDocument.sourcePage,
      notificationSerialNumber:
        record.notification
          .notificationSerialNumber,
      rawClassificationExpression:
        record.classificationExpression
          .rawClassificationExpression,
      notificationEntryDescription:
        record.notification
          .notificationEntryDescription,
      reasons:
        record.extraction
          .manualReviewReasons,
      rawSourceText: record.rawSourceText,
    }));

  await writeJson(filePath, {
    datasetId: dataset.datasetId,
    generatedAt: new Date().toISOString(),
    count: records.length,
    records,
  } satisfies ManualReviewReport);
}
