import { resolve } from "node:path";
import type {
  IndiaGstStatutorySourceDataset,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import {
  GST_09_2025_CTR_SOURCE_CORRECTIONS,
} from "../corrections/09-2025-CTR.sourceCorrections.js";
import {
  applySourceCorrections,
} from "../corrections/sourceCorrection.service.js";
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
  await readJson<IndiaGstStatutorySourceDataset>(
    inputPath,
  );

const result =
  applySourceCorrections(
    dataset,
    GST_09_2025_CTR_SOURCE_CORRECTIONS,
  );

await writeJson(
  reportPath,
  {
    valid: result.valid,
    sourceDatasetId:
      result.sourceDatasetId,
    correctedDatasetId:
      result.correctedDatasetId,
    sourceRecordCount:
      result.sourceRecordCount,
    appliedCorrectionCount:
      result.appliedCorrectionCount,
    unchangedRecordCount:
      result.unchangedRecordCount,
    errorCount:
      result.errorCount,
    warningCount:
      result.warningCount,
    issues: result.issues,
    appliedCorrections:
      result.appliedCorrections,
  },
);

if (result.valid) {
  await writeJson(
    outputPath,
    result.correctedDataset,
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
      sourceDatasetId:
        result.sourceDatasetId,
      correctedDatasetId:
        result.correctedDatasetId,
      sourceRecordCount:
        result.sourceRecordCount,
      appliedCorrectionCount:
        result.appliedCorrectionCount,
      unchangedRecordCount:
        result.unchangedRecordCount,
      errorCount:
        result.errorCount,
    },
    null,
    2,
  ),
);

if (!result.valid) {
  throw new Error(
    `Source correction failed. Review ${reportPath}. Corrected output was not written.`,
  );
}
