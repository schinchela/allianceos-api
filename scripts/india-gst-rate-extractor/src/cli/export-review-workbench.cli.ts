import { resolve } from "node:path";
import type {
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import {
  readJson,
} from "../shared/files.js";
import {
  exportReviewWorkbench,
} from "../workbench/reviewWorkbook.exporter.js";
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

const queue =
  await readJson<IndiaGstReviewQueue>(
    inputPath,
  );

await exportReviewWorkbench(
  queue,
  outputPath,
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
      anyChapterItemCount:
        queue.items.filter(
          (item) =>
            item.anyChapterRule,
        ).length,
    },
    null,
    2,
  ),
);
