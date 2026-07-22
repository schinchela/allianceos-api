import type {
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstReviewWorkbenchRow,
} from "../contracts/indiaGstReviewWorkbench.types.js";

export function mapReviewQueueToWorkbenchRows(
  queue: IndiaGstReviewQueue,
): IndiaGstReviewWorkbenchRow[] {
  return queue.items.map((item) => {
    const record =
      item.stagedRecord.record;
    const metadata = record.metadata;

    return {
      reviewItemId:
        item.reviewItemId,
      currentStatus: item.status,
      scheduleCode:
        record.scheduleCode ?? "",
      scheduleName:
        record.scheduleName ?? "",
      notificationSerialNumber:
        record
          .notificationSerialNumber ??
        "",
      classificationExpression:
        metadata
          .rawClassificationExpression,
      normalizedClassificationCode:
        record.classificationCode,
      matchScope: record.matchScope,
      statutoryDescription:
        record
          .notificationEntryDescription ??
        "",
      totalGstRate:
        record.totalGstRate,
      ...(record.cgstRate !== undefined
        ? { cgstRate: record.cgstRate }
        : {}),
      ...(record.sgstRate !== undefined
        ? { sgstRate: record.sgstRate }
        : {}),
      ...(record.igstRate !== undefined
        ? { igstRate: record.igstRate }
        : {}),
      sourcePage:
        metadata.sourcePage,
      ...(metadata.sourcePageEnd !==
      undefined
        ? {
            sourcePageEnd:
              metadata.sourcePageEnd,
          }
        : {}),
      sourceRecordId:
        metadata.sourceRecordId,
      rawSourceText:
        record.sourceNote ?? "",
      reviewReasons:
        item.reviewRequiredReasons.join(
          " | ",
        ),
      anyChapterRule:
        item.anyChapterRule,
      proposedDecision: "",
      reviewerId: "",
      reviewedAt: "",
      decisionReason: "",
      legalNote: "",
      decisionReference: "",
    };
  });
}
