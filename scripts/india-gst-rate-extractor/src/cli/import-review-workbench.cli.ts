import { resolve } from "node:path";
import type {
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import {
  readJson,
  writeJson,
} from "../shared/files.js";
import {
  importReviewWorkbook,
} from "../workbench/reviewWorkbook.importer.js";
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
const workbookPath = resolve(
  requiredArg(args, "workbook"),
);
const outputPath = resolve(
  requiredArg(args, "output"),
);
const reportPath = resolve(
  requiredArg(args, "report"),
);

const queue =
  await readJson<IndiaGstReviewQueue>(
    queuePath,
  );

const result =
  await importReviewWorkbook(
    queue,
    workbookPath,
  );

await writeJson(
  reportPath,
  {
    valid: result.valid,
    originalPendingCount:
      result.originalPendingCount,
    decisionRowCount:
      result.decisionRowCount,
    appliedDecisionCount:
      result.appliedDecisionCount,
    skippedBlankDecisionCount:
      result
        .skippedBlankDecisionCount,
    errorCount:
      result.errorCount,
    warningCount:
      result.warningCount,
    finalPendingCount:
      result.updatedQueue
        .pendingReviewCount,
    approvedCount:
      result.updatedQueue
        .approvedCount,
    rejectedCount:
      result.updatedQueue
        .rejectedCount,
    needsCorrectionCount:
      result.updatedQueue
        .needsCorrectionCount,
    issues: result.issues,
  },
);

if (result.valid) {
  await writeJson(
    outputPath,
    result.updatedQueue,
  );
}

console.log(
  JSON.stringify(
    {
      outputPath:
        result.valid
          ? outputPath
          : null,
      reportPath,
      valid: result.valid,
      decisionRowCount:
        result.decisionRowCount,
      appliedDecisionCount:
        result.appliedDecisionCount,
      skippedBlankDecisionCount:
        result
          .skippedBlankDecisionCount,
      errorCount:
        result.errorCount,
      finalPendingCount:
        result.updatedQueue
          .pendingReviewCount,
      approvedCount:
        result.updatedQueue
          .approvedCount,
      rejectedCount:
        result.updatedQueue
          .rejectedCount,
      needsCorrectionCount:
        result.updatedQueue
          .needsCorrectionCount,
    },
    null,
    2,
  ),
);

if (!result.valid) {
  throw new Error(
    `Review workbook import failed. Review ${reportPath}. The queue output was not written.`,
  );
}
