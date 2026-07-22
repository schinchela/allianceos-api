import { createHash } from "node:crypto";
import type {
  IndiaGstReviewAuditEvent,
  IndiaGstReviewDecisionInput,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import {
  recalculateReviewQueue,
} from "./reviewQueue.builder.js";

function requiredText(
  value: string,
  field: string,
): string {
  const trimmed = value.trim();

  if (!trimmed) {
    throw new Error(
      `${field} is required.`,
    );
  }

  return trimmed;
}

function buildEventId(
  queueId: string,
  decision: IndiaGstReviewDecisionInput,
): string {
  const value = [
    queueId,
    decision.reviewItemId,
    decision.decision,
    decision.reviewerId,
    decision.reviewedAt,
    decision.reason,
    decision.legalNote ?? "",
    decision.decisionReference ?? "",
  ].join("|");

  return `gstreviewevent_${createHash(
    "sha256",
  )
    .update(value, "utf8")
    .digest("hex")
    .slice(0, 32)}`;
}

export function applyReviewDecision(
  queue: IndiaGstReviewQueue,
  decision: IndiaGstReviewDecisionInput,
): IndiaGstReviewQueue {
  requiredText(
    decision.reviewerId,
    "reviewerId",
  );
  requiredText(
    decision.reason,
    "reason",
  );

  if (
    Number.isNaN(
      Date.parse(decision.reviewedAt),
    )
  ) {
    throw new Error(
      "reviewedAt must be a valid ISO date-time.",
    );
  }

  const itemIndex =
    queue.items.findIndex(
      (item) =>
        item.reviewItemId ===
        decision.reviewItemId,
    );

  if (itemIndex < 0) {
    throw new Error(
      `Review item ${decision.reviewItemId} was not found.`,
    );
  }

  const item = queue.items[itemIndex];

  if (!item) {
    throw new Error(
      "Review item resolution failed.",
    );
  }

  if (
    item.status !==
    "PENDING_REVIEW"
  ) {
    throw new Error(
      `Review item ${item.reviewItemId} is already resolved as ${item.status}. Decisions are immutable.`,
    );
  }

  if (
    item.anyChapterRule &&
    decision.decision ===
      "APPROVED" &&
    !decision.legalNote?.trim()
  ) {
    throw new Error(
      "An approved Any Chapter rule requires a legalNote.",
    );
  }

  const event:
    IndiaGstReviewAuditEvent = {
      eventId: buildEventId(
        queue.reviewQueueId,
        decision,
      ),
      previousStatus:
        item.status,
      nextStatus:
        decision.decision,
      reviewerId:
        decision.reviewerId.trim(),
      reviewedAt:
        decision.reviewedAt,
      reason:
        decision.reason.trim(),
      ...(decision.legalNote
        ? {
            legalNote:
              decision.legalNote.trim(),
          }
        : {}),
      ...(decision
        .decisionReference
        ? {
            decisionReference:
              decision
                .decisionReference
                .trim(),
          }
        : {}),
    };

  const items = [...queue.items];
  items[itemIndex] = {
    ...item,
    status: decision.decision,
    auditHistory: [
      ...item.auditHistory,
      event,
    ],
  };

  return recalculateReviewQueue({
    ...queue,
    items,
  });
}
