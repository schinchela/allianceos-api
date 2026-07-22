import type {
  IndiaGstNormalizedImportDataset,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import {
  buildValidationReport,
  writeValidationReport,
} from "../reporting/validationReport.writer.js";
import { readJson } from "../shared/files.js";
import { validateNormalizedImportDataset } from "../validation/normalizedImport.validator.js";
import { validateNormalizedProvenance } from "../validation/provenance.validator.js";
import { validateStatutorySourceDataset } from "../validation/statutorySource.validator.js";
import {
  parseArgs,
  requiredArg,
} from "./args.js";

type UnknownDataset = {
  datasetId?: unknown;
  records?: unknown;
  metadata?: unknown;
  sourceDocumentChecksumSha256?: unknown;
};

function isCanonicalDataset(
  value: UnknownDataset,
): value is IndiaGstStatutorySourceDataset {
  if (
    typeof value.datasetId !== "string" ||
    !Array.isArray(value.records)
  ) {
    return false;
  }

  const firstRecord =
    value.records[0] as
      | Record<string, unknown>
      | undefined;

  return (
    typeof value
      .sourceDocumentChecksumSha256 ===
      "string" ||
    firstRecord?.extraction !== undefined
  );
}

function isNormalizedDataset(
  value: UnknownDataset,
): value is IndiaGstNormalizedImportDataset {
  if (
    typeof value.datasetId !== "string" ||
    !Array.isArray(value.records)
  ) {
    return false;
  }

  const firstRecord =
    value.records[0] as
      | Record<string, unknown>
      | undefined;

  return (
    value.metadata !== undefined ||
    firstRecord?.classificationCode !==
      undefined
  );
}

const args =
  parseArgs(process.argv.slice(2));
const inputPath =
  requiredArg(args, "input");
const reportPath =
  requiredArg(args, "report");

const dataset =
  await readJson<UnknownDataset>(
    inputPath,
  );

let datasetType:
  | "CANONICAL_SOURCE"
  | "NORMALIZED_IMPORT";
let sourceRecordCount: number;
let normalizedRecordCount:
  | number
  | undefined;
let issues;

if (isCanonicalDataset(dataset)) {
  datasetType = "CANONICAL_SOURCE";
  sourceRecordCount =
    dataset.records.length;
  normalizedRecordCount = undefined;
  issues =
    validateStatutorySourceDataset(
      dataset,
    );
} else if (
  isNormalizedDataset(dataset)
) {
  datasetType = "NORMALIZED_IMPORT";
  sourceRecordCount =
    dataset.metadata
      .sourceRecordCount;
  normalizedRecordCount =
    dataset.records.length;
  issues = [
    ...validateNormalizedImportDataset(
      dataset,
    ),
    ...validateNormalizedProvenance(
      dataset,
    ),
  ];
} else {
  throw new Error(
    "Input JSON is neither a canonical statutory-source dataset nor a normalized import dataset.",
  );
}

const report =
  buildValidationReport(
    dataset.datasetId,
    sourceRecordCount,
    issues,
    normalizedRecordCount,
  );

await writeValidationReport(
  reportPath,
  report,
);

console.log(
  JSON.stringify(
    {
      reportPath,
      datasetType,
      valid: report.valid,
      sourceRecordCount:
        report.sourceRecordCount,
      normalizedRecordCount:
        report.normalizedRecordCount,
      errorCount:
        report.errorCount,
      warningCount:
        report.warningCount,
      infoCount:
        report.infoCount,
      manualReviewCount:
        report.manualReviewCount,
    },
    null,
    2,
  ),
);

if (!report.valid) {
  process.exitCode = 1;
}
