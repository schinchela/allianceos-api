import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PdfPageText {
  pageNumber: number;
  text: string;
  items: PdfTextItem[];
}

export interface PdfTextExtractionResult {
  pageCount: number;
  pages: PdfPageText[];
}

export async function extractPdfText(
  pdfPath: string,
): Promise<PdfTextExtractionResult> {
  const loadingTask = getDocument(pdfPath);
  const document = await loadingTask.promise;
  const pages: PdfPageText[] = [];

  for (
    let pageNumber = 1;
    pageNumber <= document.numPages;
    pageNumber += 1
  ) {
    const page = await document.getPage(pageNumber);
    const content = await page.getTextContent();

    const items: PdfTextItem[] = content.items
      .filter(
        (
          item,
        ): item is typeof item & {
          str: string;
          transform: number[];
          width: number;
          height: number;
        } =>
          "str" in item &&
          Array.isArray(item.transform),
      )
      .map((item) => ({
        text: item.str,
        x: item.transform[4] ?? 0,
        y: item.transform[5] ?? 0,
        width: item.width,
        height: item.height,
      }));

    const text = items
      .map((item) => item.text)
      .join(" ")
      .replace(/[ \t]+/gu, " ")
      .trim();

    pages.push({
      pageNumber,
      text,
      items,
    });
  }

  await document.destroy();

  return {
    pageCount: pages.length,
    pages,
  };
}
