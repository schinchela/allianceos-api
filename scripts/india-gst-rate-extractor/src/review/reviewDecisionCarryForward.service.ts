import type {
  IndiaGstReviewAuditEvent,
  IndiaGstReviewItem,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstReviewCarryForwardIssue,
  IndiaGstReviewCarryForwardOptions,
  IndiaGstReviewCarryForwardResult,
} from "../contracts/indiaGstReviewCarryForward.types.js";
import {
  recalculateReviewQueue,
} from "./reviewQueue.builder.js";

function identityKey(
  item: IndiaGstReviewItem,
): string {
  const record =
    item.stagedRecord.record;

  return [
    record.metadata.sourceRecordId,
    record.metadata.expansionIndex,
    record.classificationSystem,
    record.classificationCode,
    record.matchScope,
    record.scheduleCode ?? "",
    record.notificationNumber,
    record.notificationSerialNumber ??
      "",
    record.totalGstRate,
    record.taxability,
    record.rateEntryType,
  ].join("|");
}

function latestDecision(
  item: IndiaGstReviewItem,
): IndiaGstReviewAuditEvent | undefined {
  return item.auditHistory[
    item.auditHistory.length - 1
  ];
}

export function carryForwardApprovedReviewDecisions(
  priorQueue: IndiaGstReviewQueue,
  targetQueue: IndiaGstReviewQueue,
  options: IndiaGstReviewCarryForwardOptions,
): IndiaGstReviewCarryForwardResult {
  const issues:
    IndiaGstReviewCarryForwardIssue[] =
      [];
  const correctedIds =
    new Set(
      options.correctedSourceRecordIds,
    );
  const targetByIdentity =
    new Map<string, IndiaGstReviewItem>();

  targetQueue.items.forEach((item) => {
    const key = identityKey(item);

    if (targetByIdentity.has(key)) {
      issues.push({
        severity: "ERROR",
        code:
          "DUPLICATE_TARGET_REVIEW_IDENTITY",
        message:
          "The corrected review queue contains duplicate review identities.",
        targetReviewItemId:
          item.reviewItemId,
        sourceRecordId:
          item.sourceRecordId,
      });
      return;
    }

    targetByIdentity.set(key, item);
  });

  const updatedItems =
    targetQueue.items.map(
      (item) => ({
        ...item,
        auditHistory: [
          ...item.auditHistory,
        ],
      }),
    );
  const targetIndexByReviewId =
    new Map(
      updatedItems.map(
        (item, index) => [
          item.reviewItemId,
          index,
        ],
      ),
    );

  let carriedForwardCount = 0;
  let skippedRejectedCount = 0;
  let skippedCorrectedRecordCount = 0;
  let unmatchedPriorApprovalCount = 0;

  for (const priorItem of priorQueue.items) {
    if (
      priorItem.status === "REJECTED" ||
      priorItem.status ===
        "NEEDS_CORRECTION"
    ) {
      skippedRejectedCount += 1;
      continue;
    }

    if (
      priorItem.status !== "APPROVED"
    ) {
      continue;
    }

    if (
      correctedIds.has(
        priorItem.sourceRecordId,
      )
    ) {
      skippedCorrectedRecordCount += 1;
      continue;
    }

    const target =
      targetByIdentity.get(
        identityKey(priorItem),
      );

    if (!target) {
      unmatchedPriorApprovalCount += 1;
      issues.push({
        severity: "ERROR",
        code:
          "PRIOR_APPROVAL_TARGET_NOT_FOUND",
        message:
          "A prior approved record could not be matched safely in the corrected queue.",
        priorReviewItemId:
          priorItem.reviewItemId,
        sourceRecordId:
          priorItem.sourceRecordId,
      });
      continue;
    }

    if (
      target.status !==
      "PENDING_REVIEW"
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "TARGET_REVIEW_ITEM_NOT_PENDING",
        message:
          "A carry-forward target is not pending review.",
        priorReviewItemId:
          priorItem.reviewItemId,
        targetReviewItemId:
          target.reviewItemId,
        sourceRecordId:
          target.sourceRecordId,
      });
      continue;
    }

    const priorDecision =
      latestDecision(priorItem);

    if (!priorDecision) {
      issues.push({
        severity: "ERROR",
        code:
          "PRIOR_APPROVAL_AUDIT_EVENT_MISSING",
        message:
          "A prior approved review item has no decision audit event.",
        priorReviewItemId:
          priorItem.reviewItemId,
        sourceRecordId:
          priorItem.sourceRecordId,
      });
      continue;
    }

    const index =
      targetIndexByReviewId.get(
        target.reviewItemId,
      );

    if (index === undefined) {
      issues.push({
        severity: "ERROR",
        code:
          "TARGET_REVIEW_INDEX_MISSING",
        message:
          "The carry-forward target disappeared during processing.",
        targetReviewItemId:
          target.reviewItemId,
        sourceRecordId:
          target.sourceRecordId,
      });
      continue;
    }

    const carriedEvent:
      IndiaGstReviewAuditEvent =
      {
        eventId:
          `${priorDecision.eventId}_carried`,
        previousStatus:
          "PENDING_REVIEW",
        nextStatus: "APPROVED",
        reviewerId:
          options
            .carriedForwardReviewerId ??
          priorDecision.reviewerId,
        reviewedAt:
          options.carriedForwardAt ??
          new Date().toISOString(),
        reason:
          `Carried forward from reviewed queue ${priorQueue.reviewQueueId}: ${priorDecision.reason}`,
        ...(priorDecision.legalNote
          ? {
              legalNote:
                priorDecision.legalNote,
            }
          : {}),
        decisionReference:
          [
            priorDecision
              .decisionReference,
            `Prior review item ${priorItem.reviewItemId}`,
          ]
            .filter(Boolean)
            .join(" | "),
      };

    updatedItems[index] = {
      ...target,
      status: "APPROVED",
      auditHistory: [
        carriedEvent,
      ],
    };

    carriedForwardCount += 1;
  }

  const updatedQueue =
    recalculateReviewQueue({
      ...targetQueue,
      items: updatedItems,
    });

  const errorCount =
    issues.filter(
      (issue) =>
        issue.severity === "ERROR",
    ).length;
  const warningCount =
    issues.filter(
      (issue) =>
        issue.severity ===
        "WARNING",
    ).length;

  return {
    valid: errorCount === 0,
    priorReviewQueueId:
      priorQueue.reviewQueueId,
    targetReviewQueueId:
      targetQueue.reviewQueueId,
    priorApprovedCount:
      priorQueue.approvedCount,
    carriedForwardCount,
    skippedRejectedCount,
    skippedCorrectedRecordCount,
    unmatchedPriorApprovalCount,
    remainingPendingCount:
      updatedQueue.pendingReviewCount,
    errorCount,
    warningCount,
    issues,
    updatedQueue,
  };
}
