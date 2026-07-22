import { basename } from "node:path";
import type {
  IndiaGstNormalizedImportDataset,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import {
  normalizeStatutoryDataset,
} from "../normalization/gstRateRecord.normalizer.js";
import { sha256File } from "../shared/checksum.js";
import { nowIso } from "../shared/dates.js";
import {
  readJson,
  writeJson,
} from "../shared/files.js";
import { createId } from "../shared/ids.js";
import { parseArgs, requiredArg } from "./args.js";

const args = parseArgs(process.argv.slice(2));

const inputPath = requiredArg(args, "input");
const outputPath = requiredArg(args, "output");
const sourceVersion = requiredArg(
  args,
  "source-version",
);
const lawVersion = requiredArg(
  args,
  "law-version",
);

const source =
  await readJson<IndiaGstStatutorySourceDataset>(
    inputPath,
  );

const result = normalizeStatutoryDataset(
  source,
  {
    canonicalSourceFile:
      basename(inputPath),
  },
);

if (!result.valid) {
  const issuePath = `${outputPath}.issues.json`;

  await writeJson(issuePath, result);

  throw new Error(
    `Normalization failed. Review ${issuePath}.`,
  );
}

const canonicalChecksum =
  await sha256File(inputPath);

const firstRecord = source.records[0];

if (!firstRecord) {
  throw new Error(
    "Canonical source dataset contains no records.",
  );
}

const dataset:
  IndiaGstNormalizedImportDataset = {
  datasetId: createId("gstrate"),
  sourceAuthority:
    firstRecord.sourceDocument
      .sourceAuthority,
  sourceDocumentName:
    source.sourceDocumentName,
  sourceDocumentReference:
    firstRecord.notification
      .notificationNumber,
  sourceDocumentDate:
    firstRecord.notification
      .notificationDate,
  sourceVersion,
  sourceUrl:
    firstRecord.sourceDocument.sourceUrl ??
    "",
  checksumSha256: canonicalChecksum,
  lawVersion,
  effectiveFrom:
    firstRecord.effectivePeriod
      .effectiveFrom,
  records: result.records,
  metadata: {
    schemaVersion: "1.0.0",
    canonicalDatasetId: source.datasetId,
    canonicalSourceFile:
      basename(inputPath),
    canonicalSourceChecksumSha256:
      canonicalChecksum,
    normalizedAt: nowIso(),
    normalizerName:
      "@arthavya/india-gst-rate-extractor",
    normalizerVersion: "0.1.0",
    sourceRecordCount:
      result.sourceRecordCount,
    normalizedRecordCount:
      result.normalizedRecordCount,
    manualReviewRecordCount:
      result.records.filter(
        (record) =>
          record.metadata
            .manualReviewRequired,
      ).length,
    sourceTier:
      firstRecord.sourceDocument
        .sourceTier,
    verificationStatus:
      firstRecord.sourceDocument
        .verificationStatus,
  },
};

await writeJson(outputPath, dataset);
await writeJson(
  `${outputPath}.normalization.json`,
  result,
);

console.log(
  JSON.stringify(
    {
      outputPath,
      sourceRecordCount:
        result.sourceRecordCount,
      normalizedRecordCount:
        result.normalizedRecordCount,
      warningCount: result.warningCount,
    },
    null,
    2,
  ),
);
