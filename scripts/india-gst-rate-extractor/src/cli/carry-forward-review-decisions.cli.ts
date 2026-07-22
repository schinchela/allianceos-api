import { resolve } from "node:path";
import type {
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import {
  carryForwardApprovedReviewDecisions,
} from "../review/reviewDecisionCarryForward.service.js";
import {
  validateReviewQueue,
} from "../validation/reviewResolution.validator.js";
import {
  readJson,
  writeJson,
} from "../shared/files.js";
import {
  parseArgs,
  requiredArg,
} from "./args.js";

const args = parseArgs(
  process.argv.slice(2),
);

const priorPath = resolve(
  requiredArg(args, "prior"),
);
const targetPath = resolve(
  requiredArg(args, "target"),
);
const outputPath = resolve(
  requiredArg(args, "output"),
);
const reportPath = resolve(
  requiredArg(args, "report"),
);

const priorQueue =
  await readJson<IndiaGstReviewQueue>(
    priorPath,
  );
const targetQueue =
  await readJson<IndiaGstReviewQueue>(
    targetPath,
  );

const correctedSourceRecordIds =
  targetQueue.items
    .filter((item) => {
      const correction =
        item.stagedRecord.record
          .metadata.sourceCorrection;

      return (
        correction !== undefined &&
        correction !== null
      );
    })
    .map(
      (item) =>
        item.sourceRecordId,
    );

const result =
  carryForwardApprovedReviewDecisions(
    priorQueue,
    targetQueue,
    {
      correctedSourceRecordIds,
      carriedForwardReviewerId:
        "SYSTEM-CARRY-FORWARD",
    },
  );

const validationIssues =
  validateReviewQueue(
    result.updatedQueue,
  );

const allIssues = [
  ...result.issues,
  ...validationIssues,
];

const valid =
  result.valid &&
  !validationIssues.some(
    (issue) =>
      issue.severity === "ERROR",
  );

await writeJson(
  reportPath,
  {
    valid,
    priorReviewQueueId:
      result.priorReviewQueueId,
    targetReviewQueueId:
      result.targetReviewQueueId,
    priorApprovedCount:
      result.priorApprovedCount,
    carriedForwardCount:
      result.carriedForwardCount,
    skippedRejectedCount:
      result.skippedRejectedCount,
    skippedCorrectedRecordCount:
      result.skippedCorrectedRecordCount,
    unmatchedPriorApprovalCount:
      result
        .unmatchedPriorApprovalCount,
    remainingPendingCount:
      result.remainingPendingCount,
    errorCount:
      allIssues.filter(
        (issue) =>
          issue.severity ===
          "ERROR",
      ).length,
    warningCount:
      allIssues.filter(
        (issue) =>
          issue.severity ===
          "WARNING",
      ).length,
    correctedSourceRecordIds,
    issues: allIssues,
  },
);

if (valid) {
  await writeJson(
    outputPath,
    result.updatedQueue,
  );
}

console.log(
  JSON.stringify(
    {
      outputPath:
        valid ? outputPath : null,
      reportPath,
      valid,
      priorApprovedCount:
        result.priorApprovedCount,
      carriedForwardCount:
        result.carriedForwardCount,
      skippedRejectedCount:
        result.skippedRejectedCount,
      skippedCorrectedRecordCount:
        result.skippedCorrectedRecordCount,
      unmatchedPriorApprovalCount:
        result
          .unmatchedPriorApprovalCount,
      remainingPendingCount:
        result.remainingPendingCount,
      correctedSourceRecordCount:
        correctedSourceRecordIds.length,
    },
    null,
    2,
  ),
);

if (!valid) {
  throw new Error(
    `Review decision carry-forward failed. Review ${reportPath}. Output queue was not written.`,
  );
}
