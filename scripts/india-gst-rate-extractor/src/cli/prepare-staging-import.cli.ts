import { resolve } from "node:path";
import type {
  IndiaGstNormalizedImportDataset,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import { buildGuardedStagingImport } from "../staging/stagingImport.builder.js";
import { validateStagingImportDataset } from "../validation/stagingImport.validator.js";
import { buildStagingImportReport } from "../reporting/stagingImportReport.writer.js";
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
const reportPath = resolve(
  requiredArg(args, "report"),
);

const dataset =
  await readJson<IndiaGstNormalizedImportDataset>(
    inputPath,
  );

const result =
  buildGuardedStagingImport(dataset);

const validationIssues =
  validateStagingImportDataset(
    result.stagingDataset,
  );

result.issues.push(
  ...validationIssues,
);
result.valid =
  !result.issues.some(
    (issue) =>
      issue.severity === "ERROR",
  );

await writeJson(
  outputPath,
  result.stagingDataset,
);

await writeJson(
  reportPath,
  buildStagingImportReport(result),
);

console.log(
  JSON.stringify(
    {
      outputPath,
      reportPath,
      valid: result.valid,
      normalizedRecordCount:
        result.stagingDataset
          .normalizedRecordCount,
      stagedRecordCount:
        result.stagingDataset.records
          .length,
      readyForActivationCount:
        result.stagingDataset
          .readyForActivationCount,
      quarantinedCount:
        result.stagingDataset
          .quarantinedCount,
      duplicateCount:
        result.stagingDataset
          .duplicateCount,
      rejectedCount:
        result.stagingDataset
          .rejectedCount,
      activationBlocked:
        result.stagingDataset
          .activationBlocked,
    },
    null,
    2,
  ),
);

if (!result.valid) {
  throw new Error(
    `Staging preparation failed. Review ${reportPath}.`,
  );
}
