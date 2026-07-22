import { resolve } from "node:path";
import type {
  IndiaGstStagingImportDataset,
} from "../contracts/indiaGstStagingImport.types.js";
import { buildReviewQueue } from "../review/reviewQueue.builder.js";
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

const inputPath = resolve(
  requiredArg(args, "input"),
);
const outputPath = resolve(
  requiredArg(args, "output"),
);

const staging =
  await readJson<IndiaGstStagingImportDataset>(
    inputPath,
  );

const queue =
  buildReviewQueue(staging);
const issues =
  validateReviewQueue(queue);

await writeJson(
  outputPath,
  {
    ...queue,
    validation: {
      valid:
        !issues.some(
          (issue) =>
            issue.severity ===
            "ERROR",
        ),
      issues,
    },
  },
);

console.log(
  JSON.stringify(
    {
      outputPath,
      reviewQueueId:
        queue.reviewQueueId,
      totalReviewItemCount:
        queue.totalReviewItemCount,
      pendingReviewCount:
        queue.pendingReviewCount,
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
    `Review queue validation failed. Review ${outputPath}.`,
  );
}
