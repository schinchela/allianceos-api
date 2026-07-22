import type {
  PdfPageText,
  PdfTextItem,
} from "./pdfTextExtractor.js";

export interface PdfLayoutLineItem {
  text: string;
  x: number;
  width: number;
}

export interface PdfLayoutLine {
  y: number;
  items: PdfLayoutLineItem[];
  reconstructedText: string;
}

export interface PdfLayoutPageInspection {
  pageNumber: number;
  lineCount: number;
  minimumX: number;
  maximumX: number;
  lines: PdfLayoutLine[];
}

function roundCoordinate(
  value: number,
  precision = 1,
): number {
  const factor = 10 ** precision;

  return Math.round(value * factor) / factor;
}

function groupItemsByLine(
  items: PdfTextItem[],
  yTolerance: number,
): Array<{
  anchorY: number;
  items: PdfTextItem[];
}> {
  const sorted = [...items].sort((left, right) => {
    if (
      Math.abs(right.y - left.y) >
      yTolerance
    ) {
      return right.y - left.y;
    }

    return left.x - right.x;
  });

  const groups: Array<{
    anchorY: number;
    items: PdfTextItem[];
  }> = [];

  for (const item of sorted) {
    const existing = groups.find(
      (group) =>
        Math.abs(group.anchorY - item.y) <=
        yTolerance,
    );

    if (existing) {
      existing.items.push(item);
      continue;
    }

    groups.push({
      anchorY: item.y,
      items: [item],
    });
  }

  return groups.sort(
    (left, right) =>
      right.anchorY - left.anchorY,
  );
}

function reconstructLine(
  items: PdfTextItem[],
): string {
  const sorted = [...items].sort(
    (left, right) => left.x - right.x,
  );

  let output = "";
  let previousEndX: number | null = null;

  for (const item of sorted) {
    if (
      previousEndX !== null &&
      item.x - previousEndX > 2
    ) {
      output += " | ";
    } else if (
      output.length > 0 &&
      !output.endsWith(" ")
    ) {
      output += " ";
    }

    output += item.text;
    previousEndX = item.x + item.width;
  }

  return output.trim();
}

export function inspectPdfPageLayout(
  page: PdfPageText,
  yTolerance = 1.5,
): PdfLayoutPageInspection {
  const groups = groupItemsByLine(
    page.items,
    yTolerance,
  );

  const allX = page.items.map(
    (item) => item.x,
  );

  return {
    pageNumber: page.pageNumber,
    lineCount: groups.length,
    minimumX:
      allX.length > 0
        ? Math.min(...allX)
        : 0,
    maximumX:
      allX.length > 0
        ? Math.max(...allX)
        : 0,
    lines: groups.map((group) => {
      const sortedItems = [
        ...group.items,
      ].sort(
        (left, right) =>
          left.x - right.x,
      );

      return {
        y: roundCoordinate(
          group.anchorY,
        ),
        items: sortedItems.map(
          (item) => ({
            text: item.text,
            x: roundCoordinate(item.x),
            width: roundCoordinate(
              item.width,
            ),
          }),
        ),
        reconstructedText:
          reconstructLine(sortedItems),
      };
    }),
  };
}
