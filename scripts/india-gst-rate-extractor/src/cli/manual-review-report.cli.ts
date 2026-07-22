import type {
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import {
  writeManualReviewReport,
} from "../reporting/manualReviewReport.writer.js";
import { readJson } from "../shared/files.js";
import {
  parseArgs,
  requiredArg,
} from "./args.js";

const args =
  parseArgs(process.argv.slice(2));
const inputPath =
  requiredArg(args, "input");
const reportPath =
  requiredArg(args, "report");

const dataset =
  await readJson<IndiaGstStatutorySourceDataset>(
    inputPath,
  );

await writeManualReviewReport(
  reportPath,
  dataset,
);

const manualReviewCount =
  dataset.records.filter(
    (record) =>
      record.extraction
        .manualReviewRequired,
  ).length;

console.log(
  JSON.stringify(
    {
      reportPath,
      datasetId:
        dataset.datasetId,
      sourceRecordCount:
        dataset.records.length,
      manualReviewCount,
    },
    null,
    2,
  ),
);
