import type {
  IndiaGstActivationCandidate,
  IndiaGstReviewIssue,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";

export function validateReviewQueue(
  queue: IndiaGstReviewQueue,
): IndiaGstReviewIssue[] {
  const issues: IndiaGstReviewIssue[] =
    [];
  const itemIds = new Set<string>();
  const stagingIds = new Set<string>();

  queue.items.forEach((item) => {
    if (itemIds.has(item.reviewItemId)) {
      issues.push({
        severity: "ERROR",
        code:
          "DUPLICATE_REVIEW_ITEM_ID",
        message:
          "Duplicate review item ID detected.",
        reviewItemId:
          item.reviewItemId,
        stagingRecordId:
          item.stagingRecordId,
      });
    }

    itemIds.add(item.reviewItemId);

    if (
      stagingIds.has(
        item.stagingRecordId,
      )
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "DUPLICATE_REVIEW_STAGING_RECORD",
        message:
          "The same staging record appears more than once in the review queue.",
        reviewItemId:
          item.reviewItemId,
        stagingRecordId:
          item.stagingRecordId,
      });
    }

    stagingIds.add(
      item.stagingRecordId,
    );

    if (
      item.stagedRecord.status !==
      "QUARANTINED"
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "NON_QUARANTINED_RECORD_IN_REVIEW_QUEUE",
        message:
          "Only quarantined staging records may enter the review queue.",
        reviewItemId:
          item.reviewItemId,
        stagingRecordId:
          item.stagingRecordId,
      });
    }

    if (
      item.status ===
        "PENDING_REVIEW" &&
      item.auditHistory.length > 0
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "PENDING_ITEM_HAS_DECISION_HISTORY",
        message:
          "A pending review item cannot already contain a decision event.",
        reviewItemId:
          item.reviewItemId,
      });
    }

    if (
      item.status !==
        "PENDING_REVIEW" &&
      item.auditHistory.length !== 1
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "RESOLVED_ITEM_REQUIRES_SINGLE_IMMUTABLE_DECISION",
        message:
          "A resolved review item must contain exactly one immutable decision event.",
        reviewItemId:
          item.reviewItemId,
      });
    }

    if (
      item.anyChapterRule &&
      item.status === "APPROVED" &&
      !item.auditHistory[0]
        ?.legalNote?.trim()
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "APPROVED_ANY_CHAPTER_LEGAL_NOTE_REQUIRED",
        message:
          "Approved Any Chapter items require a reviewer legal note.",
        reviewItemId:
          item.reviewItemId,
      });
    }
  });

  const counts = {
    pending: queue.items.filter(
      (item) =>
        item.status ===
        "PENDING_REVIEW",
    ).length,
    approved: queue.items.filter(
      (item) =>
        item.status === "APPROVED",
    ).length,
    rejected: queue.items.filter(
      (item) =>
        item.status === "REJECTED",
    ).length,
    correction: queue.items.filter(
      (item) =>
        item.status ===
        "NEEDS_CORRECTION",
    ).length,
  };

  if (
    counts.pending !==
      queue.pendingReviewCount ||
    counts.approved !==
      queue.approvedCount ||
    counts.rejected !==
      queue.rejectedCount ||
    counts.correction !==
      queue.needsCorrectionCount ||
    queue.items.length !==
      queue.totalReviewItemCount
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "REVIEW_QUEUE_COUNT_MISMATCH",
      message:
        "Review queue summary counts do not match review items.",
    });
  }

  return issues;
}

export function validateActivationCandidate(
  candidate:
    IndiaGstActivationCandidate,
): IndiaGstReviewIssue[] {
  const issues: IndiaGstReviewIssue[] =
    [];

  if (
    candidate.activationBlocked &&
    candidate.candidateStatus !==
      "BLOCKED"
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "BLOCKED_CANDIDATE_STATUS_MISMATCH",
      message:
        "An activation-blocked candidate must have BLOCKED status.",
    });
  }

  if (
    !candidate.activationBlocked &&
    candidate.candidateStatus !==
      "ELIGIBLE_FOR_MANUAL_ACTIVATION"
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ELIGIBLE_CANDIDATE_STATUS_MISMATCH",
      message:
        "An unblocked candidate must be marked eligible for manual activation.",
    });
  }

  if (
    candidate.records.length !==
    candidate.includedRecordCount
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_CANDIDATE_COUNT_MISMATCH",
      message:
        "Activation candidate record count does not reconcile.",
    });
  }

  if (
    candidate.records.some(
      (record) =>
        record.status ===
          "QUARANTINED" &&
        record
          .automaticActivationAllowed,
    )
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "REVIEWED_RECORD_AUTO_ACTIVATION_FORBIDDEN",
      message:
        "A reviewed quarantined record cannot become automatically activatable.",
    });
  }

  return issues;
}
