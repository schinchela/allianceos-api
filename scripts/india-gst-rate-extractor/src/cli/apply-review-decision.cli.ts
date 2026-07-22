import { resolve } from "node:path";
import type {
  IndiaGstReviewDecisionInput,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import { applyReviewDecision } from "../review/reviewDecision.service.js";
import { validateReviewQueue } from "../validation/reviewResolution.validator.js";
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

const queuePath = resolve(
  requiredArg(args, "queue"),
);
const decisionPath = resolve(
  requiredArg(args, "decision"),
);
const outputPath = resolve(
  requiredArg(args, "output"),
);

const queue =
  await readJson<IndiaGstReviewQueue>(
    queuePath,
  );
const decision =
  await readJson<IndiaGstReviewDecisionInput>(
    decisionPath,
  );

const updated =
  applyReviewDecision(
    queue,
    decision,
  );
const issues =
  validateReviewQueue(updated);

await writeJson(
  outputPath,
  updated,
);

console.log(
  JSON.stringify(
    {
      outputPath,
      reviewItemId:
        decision.reviewItemId,
      decision:
        decision.decision,
      pendingReviewCount:
        updated.pendingReviewCount,
      approvedCount:
        updated.approvedCount,
      rejectedCount:
        updated.rejectedCount,
      needsCorrectionCount:
        updated.needsCorrectionCount,
      valid:
        !issues.some(
          (issue) =>
            issue.severity ===
            "ERROR",
        ),
    },
    null,
    2,
  ),
);

if (
  issues.some(
    (issue) =>
      issue.severity === "ERROR",
  )
) {
  throw new Error(
    "Updated review queue failed validation.",
  );
}
