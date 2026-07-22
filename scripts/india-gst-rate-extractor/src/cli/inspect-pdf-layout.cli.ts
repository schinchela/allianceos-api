import { basename } from "node:path";
import {
  extractPdfText,
} from "../extraction/pdfTextExtractor.js";
import {
  inspectPdfPageLayout,
} from "../extraction/pdfLayoutInspector.js";
import {
  writeJson,
} from "../shared/files.js";
import {
  parseArgs,
  requiredArg,
} from "./args.js";

const args = parseArgs(
  process.argv.slice(2),
);

const pdfPath = requiredArg(args, "pdf");
const outputPath = requiredArg(
  args,
  "output",
);

const pageArgument =
  typeof args.page === "string"
    ? args.page
    : "";

const pageNumbers = pageArgument
  .split(",")
  .map((value) =>
    Number.parseInt(value.trim(), 10),
  )
  .filter(
    (value) =>
      Number.isInteger(value) &&
      value > 0,
  );

if (pageNumbers.length === 0) {
  throw new Error(
    "Supply --page with one or more page numbers, for example --page 1,3,19.",
  );
}

const pdf = await extractPdfText(pdfPath);

const requestedPages = pageNumbers.map(
  (pageNumber) => {
    const page = pdf.pages.find(
      (candidate) =>
        candidate.pageNumber ===
        pageNumber,
    );

    if (!page) {
      throw new Error(
        `Page ${pageNumber} does not exist in ${basename(
          pdfPath,
        )}.`,
      );
    }

    return inspectPdfPageLayout(page);
  },
);

await writeJson(outputPath, {
  sourceFile: basename(pdfPath),
  inspectedPages: pageNumbers,
  generatedAt: new Date().toISOString(),
  pages: requestedPages,
});

console.log(
  JSON.stringify(
    {
      outputPath,
      inspectedPages: pageNumbers,
      lineCounts:
        requestedPages.map(
          (page) => ({
            pageNumber:
              page.pageNumber,
            lineCount: page.lineCount,
          }),
        ),
    },
    null,
    2,
  ),
);
