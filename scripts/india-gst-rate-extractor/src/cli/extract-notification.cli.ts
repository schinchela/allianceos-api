import { basename } from "node:path";
import type {
  IndiaGstClassificationSystem,
  IndiaGstNotificationType,
  IndiaGstSourceTier,
  IndiaGstSourceVerificationStatus,
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import { extractPdfText } from "../extraction/pdfTextExtractor.js";
import { extractStatutoryRows } from "../extraction/statutoryRowExtractor.js";
import { sha256File } from "../shared/checksum.js";
import { nowIso } from "../shared/dates.js";
import { writeJson } from "../shared/files.js";
import { createId } from "../shared/ids.js";
import { parseArgs, requiredArg } from "./args.js";

const args = parseArgs(process.argv.slice(2));

const pdfPath = requiredArg(args, "pdf");
const outputPath = requiredArg(args, "output");
const authority = requiredArg(
  args,
  "authority",
);
const sourceTier = requiredArg(
  args,
  "source-tier",
) as IndiaGstSourceTier;
const verificationStatus = requiredArg(
  args,
  "verification-status",
) as IndiaGstSourceVerificationStatus;
const notificationNumber = requiredArg(
  args,
  "notification-number",
);
const notificationDate = requiredArg(
  args,
  "notification-date",
);
const notificationType = requiredArg(
  args,
  "notification-type",
) as IndiaGstNotificationType;
const effectiveFrom = requiredArg(
  args,
  "effective-from",
);
const classificationSystem = requiredArg(
  args,
  "classification-system",
) as IndiaGstClassificationSystem;
const sourceUrl =
  typeof args["source-url"] === "string"
    ? args["source-url"]
    : undefined;

const checksum = await sha256File(pdfPath);
const pdf = await extractPdfText(pdfPath);

if (
  pdf.pages.every(
    (page) => page.text.length === 0,
  )
) {
  throw new Error(
    "PDF contains no usable text. OCR is not automatically permitted.",
  );
}

const records = extractStatutoryRows(pdf, {
  sourceFile: basename(pdfPath),
  sourceFileChecksumSha256: checksum,
  sourceAuthority: authority,
  sourceTier,
  verificationStatus,
  ...(sourceUrl ? { sourceUrl } : {}),
  notificationNumber,
  notificationDate,
  notificationType,
  effectiveFrom,
  classificationSystem,
  extractorVersion: "0.1.0",
});

const dataset: IndiaGstStatutorySourceDataset =
  {
    schemaVersion: "1.0.0",
    datasetId: createId("gstsrc"),
    jurisdiction: "INDIA",
    taxRegime: "GST",
    sourceDocumentName: basename(pdfPath),
    sourceDocumentChecksumSha256:
      checksum,
    generatedAt: nowIso(),
    generatorName:
      "@arthavya/india-gst-rate-extractor",
    generatorVersion: "0.1.0",
    records,
    metadata: {
      pageCount: pdf.pageCount,
      candidateRecordCount: records.length,
    },
  };

await writeJson(outputPath, dataset);

console.log(
  JSON.stringify(
    {
      outputPath,
      pageCount: pdf.pageCount,
      recordCount: records.length,
      manualReviewCount: records.filter(
        (record) =>
          record.extraction
            .manualReviewRequired,
      ).length,
    },
    null,
    2,
  ),
);
