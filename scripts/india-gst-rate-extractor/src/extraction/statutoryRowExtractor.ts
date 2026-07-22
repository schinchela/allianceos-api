import type {
  IndiaGstClassificationSystem,
  IndiaGstExtractionConfidence,
  IndiaGstNotificationType,
  IndiaGstSourceTier,
  IndiaGstSourceVerificationStatus,
  IndiaGstStatutorySourceRecord,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import {
  parseClassificationExpression,
} from "../classification/classificationExpression.parser.js";
import {
  parseLegalConditions,
} from "../conditions/legalCondition.parser.js";
import { createId } from "../shared/ids.js";
import { nowIso } from "../shared/dates.js";
import type {
  PdfPageText,
  PdfTextExtractionResult,
  PdfTextItem,
} from "./pdfTextExtractor.js";

export interface StatutoryRowExtractionOptions {
  sourceFile: string;
  sourceFileChecksumSha256: string;
  sourceAuthority: string;
  sourceTier: IndiaGstSourceTier;
  verificationStatus:
    IndiaGstSourceVerificationStatus;
  sourceUrl?: string;
  notificationNumber: string;
  notificationDate: string;
  notificationType: IndiaGstNotificationType;
  effectiveFrom: string;
  classificationSystem:
    IndiaGstClassificationSystem;
  extractorVersion: string;
}

interface ScheduleContext {
  scheduleCode: string;
  scheduleName: string;
  statutoryRateText: string;
  componentRate: number;
  totalGstRate: number;
}

interface MutableSourceRow {
  serialNumber: string;
  classificationParts: string[];
  descriptionParts: string[];
  sourcePage: number;
  sourcePageEnd: number;
  sourceRowSequence: number;
  schedule: ScheduleContext;
  rawLines: string[];
}

interface GeometryLine {
  y: number;
  items: PdfTextItem[];
}

const SERIAL_COLUMN_MIN_X = 100;
const SERIAL_COLUMN_MAX_X = 135;
const Y_TOLERANCE = 1.5;

const SERIAL_PATTERN = /^(\d{1,4})\.$/u;


interface ScheduleGeometryProfile {
  classificationStartX: number;
  descriptionStartX: number;
}

function geometryForSchedule(
  scheduleCode: string,
): ScheduleGeometryProfile {
  switch (scheduleCode) {
    case "SCHEDULE_I":
      return {
        classificationStartX: 140,
        descriptionStartX: 260,
      };

    case "SCHEDULE_IV":
    case "SCHEDULE_V":
    case "SCHEDULE_VI":
      return {
        classificationStartX: 160,
        descriptionStartX: 230,
      };

    case "SCHEDULE_II":
    case "SCHEDULE_III":
    case "SCHEDULE_VII":
    default:
      return {
        classificationStartX: 130,
        descriptionStartX: 250,
      };
  }
}

function looksLikeClassificationContinuation(
  value: string,
): boolean {
  const normalized = normalizeText(value);

  if (normalized.length === 0) {
    return false;
  }

  if (
    /^(?:Any|any)\s+(?:other\s+)?Chapter$/u.test(
      normalized,
    )
  ) {
    return true;
  }

  if (
    /^(?:Chapter\s+)?\d{2}(?:\s?\d{2}){0,3}(?:\s*(?:,|or)\s*(?:\d{2}(?:\s?\d{2}){0,3}|(?:any|Any)\s+(?:other\s+)?Chapter))*[\])]?$/u.test(
      normalized,
    )
  ) {
    return true;
  }

  if (
    /^[\d\s,()[\]./-]+$/u.test(
      normalized,
    )
  ) {
    return true;
  }

  return false;
}

function normalizeText(
  value: string,
): string {
  return value
    .replace(/\u00a0/gu, " ")
    .replace(/[ \t]+/gu, " ")
    .trim();
}

function appendText(
  parts: string[],
  value: string,
): void {
  const normalized = normalizeText(value);

  if (normalized.length > 0) {
    parts.push(normalized);
  }
}

function joinParts(parts: string[]): string {
  return parts
    .join(" ")
    .replace(/\s+([,\])])/gu, "$1")
    .replace(/([\[(])\s+/gu, "$1")
    .replace(/\s+/gu, " ")
    .trim();
}

interface ClassificationBoundaryResult {
  classificationText: string;
  overflowDescription: string;
}

function splitClassificationOverflow(
  value: string,
): ClassificationBoundaryResult {
  const normalized = joinParts([value]);

  if (normalized.length === 0) {
    return {
      classificationText: "",
      overflowDescription: "",
    };
  }

  const anyChapterMatch = normalized.match(
    /^(Any chapter)(?:\s+(.+))?$/iu,
  );

  if (anyChapterMatch) {
    return {
      classificationText:
        anyChapterMatch[1] ?? "Any chapter",
      overflowDescription:
        anyChapterMatch[2] ?? "",
    };
  }

  const chapterAlternativeMatch =
    normalized.match(
      /^(\d{2}\s+or\s+(?:any|Any)\s+(?:other\s+)?Chapter)(?:\s+(.+))?$/u,
    );

  if (chapterAlternativeMatch) {
    return {
      classificationText:
        chapterAlternativeMatch[1] ?? "",
      overflowDescription:
        chapterAlternativeMatch[2] ?? "",
    };
  }

  const bracketedMatch = normalized.match(
    /^((?:\d{2}(?:\s?\d{2}){0,3})\s*[\[(](?:Except|except|other than)[^\])]+[\])](?:\s+or\s+\d{2}(?:\s?\d{2}){0,3})?)(?:\s+(.+))?$/u,
  );

  if (bracketedMatch) {
    return {
      classificationText:
        bracketedMatch[1] ?? "",
      overflowDescription:
        bracketedMatch[2] ?? "",
    };
  }

  const codeListMatch = normalized.match(
    /^((?:\d{2}(?:\s?\d{2}){0,3})(?:\s*(?:,|or)\s*\d{2}(?:\s?\d{2}){0,3})*)(?:\s+(.+))?$/u,
  );

  if (codeListMatch) {
    return {
      classificationText:
        codeListMatch[1] ?? "",
      overflowDescription:
        codeListMatch[2] ?? "",
    };
  }

  return {
    classificationText: normalized,
    overflowDescription: "",
  };
}

function groupPageItemsByLine(
  page: PdfPageText,
): GeometryLine[] {
  const sorted = [...page.items].sort(
    (left, right) => {
      if (
        Math.abs(right.y - left.y) >
        Y_TOLERANCE
      ) {
        return right.y - left.y;
      }

      return left.x - right.x;
    },
  );

  const lines: GeometryLine[] = [];

  for (const item of sorted) {
    const line = lines.find(
      (candidate) =>
        Math.abs(candidate.y - item.y) <=
        Y_TOLERANCE,
    );

    if (line) {
      line.items.push(item);
      continue;
    }

    lines.push({
      y: item.y,
      items: [item],
    });
  }

  return lines
    .map((line) => ({
      ...line,
      items: [...line.items].sort(
        (left, right) => left.x - right.x,
      ),
    }))
    .sort((left, right) => right.y - left.y);
}

function textInRange(
  items: PdfTextItem[],
  minimumX: number,
  maximumX: number,
): string {
  return joinParts(
    items
      .filter(
        (item) =>
          item.x >= minimumX &&
          item.x < maximumX,
      )
      .map((item) => item.text),
  );
}

function fullLineText(
  items: PdfTextItem[],
): string {
  return joinParts(
    items.map((item) => item.text),
  );
}

function findSerialNumber(
  items: PdfTextItem[],
): string | null {
  for (const item of items) {
    if (
      item.x < SERIAL_COLUMN_MIN_X ||
      item.x >= SERIAL_COLUMN_MAX_X
    ) {
      continue;
    }

    const match = normalizeText(
      item.text,
    ).match(SERIAL_PATTERN);

    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

function isTableHeader(
  lineText: string,
): boolean {
  const normalized =
    lineText.toLowerCase();

  return (
    normalized === "s. no." ||
    normalized.startsWith(
      "s. no. chapter",
    ) ||
    normalized === "(1) (2) (3)" ||
    normalized === "(1)" ||
    normalized === "(2)" ||
    normalized === "(3)" ||
    normalized.includes(
      "chapter/heading/sub-heading",
    ) ||
    normalized.includes(
      "heading/tariff item",
    ) ||
    normalized.includes(
      "description of goods",
    ) ||
    /^\(1\).*\(2\).*\(3\)$/u.test(
      lineText,
    )
  );
}

function resolveSchedule(
  lineText: string,
  notificationType: IndiaGstNotificationType,
): ScheduleContext | null {
  const normalized =
    normalizeText(lineText)
      .replace(/[–—−]/gu, "-")
      .toUpperCase();

  const scheduleDefinitions: Array<{
    roman: string;
    componentRate: number;
  }> = [
    {
      roman: "VII",
      componentRate: 14,
    },
    {
      roman: "VI",
      componentRate: 0.75,
    },
    {
      roman: "V",
      componentRate: 0.125,
    },
    {
      roman: "IV",
      componentRate: 1.5,
    },
    {
      roman: "III",
      componentRate: 20,
    },
    {
      roman: "II",
      componentRate: 9,
    },
    {
      roman: "I",
      componentRate: 2.5,
    },
  ];

  const matched =
    scheduleDefinitions.find(
      ({ roman }) =>
        normalized.includes(
          `SCHEDULE ${roman}`,
        ) &&
        normalized.includes("%"),
    );

  if (!matched) {
    return null;
  }

  const totalGstRate =
    notificationType ===
      "CENTRAL_TAX_RATE" ||
    notificationType ===
      "UNION_TERRITORY_TAX_RATE"
      ? matched.componentRate * 2
      : matched.componentRate;

  return {
    scheduleCode:
      `SCHEDULE_${matched.roman}`,
    scheduleName:
      `Schedule ${matched.roman}`,
    statutoryRateText:
      `${matched.componentRate}%`,
    componentRate:
      matched.componentRate,
    totalGstRate,
  };
}

function buildLegalTreatment(
  schedule: ScheduleContext,
  notificationType: IndiaGstNotificationType,
): IndiaGstStatutorySourceRecord["legalTreatment"] {
  const base = {
    rateEntryType: "STANDARD" as const,
    taxability: "TAXABLE" as const,
    totalGstRate: schedule.totalGstRate,
    reverseChargeApplicable: false,
    inputTaxCreditAllowed: null,
  };

  switch (notificationType) {
    case "CENTRAL_TAX_RATE":
      return {
        ...base,
        cgstRate: schedule.componentRate,
        sgstRate: schedule.componentRate,
        igstRate: schedule.totalGstRate,
      };

    case "UNION_TERRITORY_TAX_RATE":
      return {
        ...base,
        cgstRate: schedule.componentRate,
        utgstRate: schedule.componentRate,
        igstRate: schedule.totalGstRate,
      };

    case "INTEGRATED_TAX_RATE":
      return {
        ...base,
        cgstRate:
          schedule.totalGstRate / 2,
        sgstRate:
          schedule.totalGstRate / 2,
        igstRate:
          schedule.totalGstRate,
      };

    case "COMPENSATION_CESS_RATE":
      return {
        ...base,
        rateEntryType: "CESS_ONLY",
        totalGstRate: 0,
        cessRate: schedule.componentRate,
      };
  }
}

function finalizeRow(
  row: MutableSourceRow,
  options: StatutoryRowExtractionOptions,
): IndiaGstStatutorySourceRecord {
  const rawClassificationText =
    joinParts(row.classificationParts);
  const boundary =
    splitClassificationOverflow(
      rawClassificationText,
    );
  const classificationText =
    boundary.classificationText;
  const description =
    joinParts([
      boundary.overflowDescription,
      ...row.descriptionParts,
    ]);
  const parsed =
    parseClassificationExpression(
      classificationText,
    );
  const legalConditions =
    parseLegalConditions(description);

  const manualReviewReasons = [
    ...parsed.warnings,
  ];

  if (!legalConditions.machineResolvable) {
    manualReviewReasons.push(
      "Description contains legal conditions that require review.",
    );
  }

  if (
    classificationText.length === 0
  ) {
    manualReviewReasons.push(
      "Classification expression is empty.",
    );
  }

  if (description.length === 0) {
    manualReviewReasons.push(
      "Statutory description is empty.",
    );
  }

  const extractionConfidence:
    IndiaGstExtractionConfidence =
    manualReviewReasons.length === 0
      ? "HIGH"
      : "LOW";

  return {
    sourceRecordId: createId("gsrc"),
    jurisdiction: "INDIA",
    taxRegime: "GST",
    statutoryLayer:
      options.notificationType ===
      "COMPENSATION_CESS_RATE"
        ? "COMPENSATION_CESS"
        : "BASE_GST_RATE",
    classificationSystem:
      options.classificationSystem,
    sourceDocument: {
      sourceFile: options.sourceFile,
      sourceFileChecksumSha256:
        options.sourceFileChecksumSha256,
      sourcePage: row.sourcePage,
      ...(row.sourcePageEnd >
      row.sourcePage
        ? {
            sourcePageEnd:
              row.sourcePageEnd,
          }
        : {}),
      sourceRowSequence:
        row.sourceRowSequence,
      sourceAuthority:
        options.sourceAuthority,
      sourceTier: options.sourceTier,
      verificationStatus:
        options.verificationStatus,
      ...(options.sourceUrl
        ? {
            sourceUrl:
              options.sourceUrl,
          }
        : {}),
    },
    notification: {
      notificationNumber:
        options.notificationNumber,
      notificationDate:
        options.notificationDate,
      notificationType:
        options.notificationType,
      notificationSerialNumber:
        row.serialNumber,
      notificationEntryDescription:
        description,
    },
    effectivePeriod: {
      effectiveFrom:
        options.effectiveFrom,
    },
    schedule: {
      scheduleCode:
        row.schedule.scheduleCode,
      scheduleName:
        row.schedule.scheduleName,
      statutoryRateText:
        row.schedule.statutoryRateText,
    },
    classificationExpression:
      parsed.expression,
    legalConditions,
    legalTreatment: buildLegalTreatment(
      row.schedule,
      options.notificationType,
    ),
    extraction: {
      extractionMethod:
        "PDF_TEXT_LAYOUT",
      extractionConfidence,
      extractedAt: nowIso(),
      extractorVersion:
        options.extractorVersion,
      manualReviewRequired:
        manualReviewReasons.length > 0,
      manualReviewReasons,
    },
    rawSourceText: joinParts(
      row.rawLines,
    ),
  };
}

export function extractStatutoryRows(
  pdf: PdfTextExtractionResult,
  options: StatutoryRowExtractionOptions,
): IndiaGstStatutorySourceRecord[] {
  const records:
    IndiaGstStatutorySourceRecord[] = [];

  let activeSchedule:
    ScheduleContext | null = null;
  let activeRow:
    MutableSourceRow | null = null;
  let sourceRowSequence = 0;

  const flushActiveRow = (): void => {
    if (!activeRow) {
      return;
    }

    records.push(
      finalizeRow(activeRow, options),
    );
    activeRow = null;
  };

  for (const page of pdf.pages) {
    const lines =
      groupPageItemsByLine(page);

    for (const line of lines) {
      const lineText =
        fullLineText(line.items);

      const detectedSchedule =
        resolveSchedule(
          lineText,
          options.notificationType,
        );

      if (detectedSchedule) {
        flushActiveRow();
        activeSchedule =
          detectedSchedule;
        continue;
      }

      if (
        !activeSchedule ||
        isTableHeader(lineText)
      ) {
        continue;
      }

      const serialNumber =
        findSerialNumber(line.items);

      const geometry =
        geometryForSchedule(
          activeSchedule.scheduleCode,
        );

      const classificationText =
        textInRange(
          line.items,
          geometry.classificationStartX,
          geometry.descriptionStartX,
        );

      const descriptionText =
        textInRange(
          line.items,
          geometry.descriptionStartX,
          Number.POSITIVE_INFINITY,
        );

      if (serialNumber) {
        flushActiveRow();
        sourceRowSequence += 1;

        activeRow = {
          serialNumber,
          classificationParts: [],
          descriptionParts: [],
          sourcePage: page.pageNumber,
          sourcePageEnd: page.pageNumber,
          sourceRowSequence,
          schedule: activeSchedule,
          rawLines: [],
        };

        appendText(
          activeRow.classificationParts,
          classificationText,
        );
        appendText(
          activeRow.descriptionParts,
          descriptionText,
        );
        appendText(
          activeRow.rawLines,
          lineText,
        );

        continue;
      }

      if (!activeRow) {
        continue;
      }

      const hasClassificationContinuation =
        classificationText.length > 0;
      const hasDescriptionContinuation =
        descriptionText.length > 0;

      if (
        !hasClassificationContinuation &&
        !hasDescriptionContinuation
      ) {
        continue;
      }

      activeRow.sourcePageEnd =
        page.pageNumber;

      if (
        classificationText.length > 0 &&
        looksLikeClassificationContinuation(
          classificationText,
        )
      ) {
        appendText(
          activeRow.classificationParts,
          classificationText,
        );
      } else {
        appendText(
          activeRow.descriptionParts,
          classificationText,
        );
      }

      appendText(
        activeRow.descriptionParts,
        descriptionText,
      );
      appendText(
        activeRow.rawLines,
        lineText,
      );
    }
  }

  flushActiveRow();

  return records;
}
