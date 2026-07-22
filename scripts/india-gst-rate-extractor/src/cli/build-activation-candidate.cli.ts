import { resolve } from "node:path";
import type {
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstStagingImportDataset,
} from "../contracts/indiaGstStagingImport.types.js";
import { buildActivationCandidate } from "../review/activationCandidate.builder.js";
import {
  validateActivationCandidate,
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

const stagingPath = resolve(
  requiredArg(args, "staging"),
);
const queuePath = resolve(
  requiredArg(args, "queue"),
);
const outputPath = resolve(
  requiredArg(args, "output"),
);

const staging =
  await readJson<IndiaGstStagingImportDataset>(
    stagingPath,
  );
const queue =
  await readJson<IndiaGstReviewQueue>(
    queuePath,
  );

const reviewIssues =
  validateReviewQueue(queue);

if (
  reviewIssues.some(
    (issue) =>
      issue.severity === "ERROR",
  )
) {
  throw new Error(
    "Review queue is invalid and cannot produce an activation candidate.",
  );
}

const candidate =
  buildActivationCandidate(
    staging,
    queue,
  );
const candidateIssues =
  validateActivationCandidate(
    candidate,
  );

await writeJson(
  outputPath,
  {
    ...candidate,
    validation: {
      valid:
        !candidateIssues.some(
          (issue) =>
            issue.severity ===
            "ERROR",
        ),
      issues:
        candidateIssues,
    },
  },
);

console.log(
  JSON.stringify(
    {
      outputPath,
      activationCandidateId:
        candidate
          .activationCandidateId,
      candidateStatus:
        candidate.candidateStatus,
      includedRecordCount:
        candidate
          .includedRecordCount,
      automaticallyReadyCount:
        candidate
          .automaticallyReadyCount,
      manuallyApprovedCount:
        candidate
          .manuallyApprovedCount,
      excludedRecordCount:
        candidate
          .excludedRecordCount,
      blockedRecordCount:
        candidate
          .blockedRecordCount,
      activationBlocked:
        candidate
          .activationBlocked,
    },
    null,
    2,
  ),
);

if (
  candidateIssues.some(
    (issue) =>
      issue.severity === "ERROR",
  )
) {
  throw new Error(
    "Activation candidate failed validation.",
  );
}
