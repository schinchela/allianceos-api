import ExcelJS from "exceljs";
import type {
  IndiaGstReviewDecisionInput,
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import type {
  IndiaGstReviewWorkbookImportResult,
  ParsedReviewWorkbookDecisions,
} from "../contracts/indiaGstReviewWorkbench.types.js";
import {
  INDIA_GST_WORKBENCH_DECISIONS,
} from "../contracts/indiaGstReviewWorkbench.types.js";
import {
  applyReviewDecision,
} from "../review/reviewDecision.service.js";
import {
  validateReviewQueue,
} from "../validation/reviewResolution.validator.js";

function cellText(
  cell: ExcelJS.Cell,
): string {
  const value = cell.value;

  if (
    value === null ||
    value === undefined
  ) {
    return "";
  }

  if (typeof value === "string") {
    return value.trim();
  }

  if (
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return String(value).trim();
  }

  if (
    value instanceof Date
  ) {
    return value.toISOString();
  }

  if (
    typeof value === "object" &&
    "text" in value &&
    typeof value.text === "string"
  ) {
    return value.text.trim();
  }

  return String(value).trim();
}

function excelSerialToIso(
  serial: number,
  date1904: boolean,
): string {
  const wholeDays = Math.floor(serial);
  const dayFraction =
    serial - wholeDays;
  const epoch = date1904
    ? Date.UTC(1904, 0, 1)
    : Date.UTC(1899, 11, 30);
  const milliseconds =
    epoch +
    wholeDays * 86_400_000 +
    Math.round(
      dayFraction * 86_400_000,
    );

  return new Date(
    milliseconds,
  ).toISOString();
}

function parseLocaleDateTime(
  value: string,
): string | null {
  const trimmed = value.trim();

  if (!trimmed) {
    return null;
  }

  const direct = Date.parse(trimmed);

  if (!Number.isNaN(direct)) {
    return new Date(direct).toISOString();
  }

  const match = trimmed.match(
    /^(\d{1,2})[\/\-\.](\d{1,2})[\/\-\.](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?)?$/,
  );

  if (!match) {
    return null;
  }

  const [
    ,
    dayText,
    monthText,
    yearText,
    hourText = "0",
    minuteText = "0",
    secondText = "0",
    millisecondText = "0",
  ] = match;

  const day = Number(dayText);
  const month = Number(monthText);
  const year = Number(yearText);
  const hour = Number(hourText);
  const minute = Number(minuteText);
  const second = Number(secondText);
  const millisecond = Number(
    millisecondText.padEnd(
      3,
      "0",
    ),
  );

  const candidate = new Date(
    Date.UTC(
      year,
      month - 1,
      day,
      hour,
      minute,
      second,
      millisecond,
    ),
  );

  if (
    candidate.getUTCFullYear() !==
      year ||
    candidate.getUTCMonth() !==
      month - 1 ||
    candidate.getUTCDate() !==
      day ||
    candidate.getUTCHours() !==
      hour ||
    candidate.getUTCMinutes() !==
      minute ||
    candidate.getUTCSeconds() !==
      second
  ) {
    return null;
  }

  return candidate.toISOString();
}

function reviewedAtText(
  cell: ExcelJS.Cell,
  date1904: boolean,
): string {
  const value = cell.value;

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (
    typeof value === "number" &&
    Number.isFinite(value)
  ) {
    return excelSerialToIso(
      value,
      date1904,
    );
  }

  const text = cellText(cell);
  const parsed =
    parseLocaleDateTime(text);

  return parsed ?? text;
}

function parseDecision(
  value: string,
):
  | IndiaGstReviewDecisionInput["decision"]
  | undefined {
  const normalized =
    value.trim().toUpperCase();

  if (!normalized) {
    return undefined;
  }

  if (
    INDIA_GST_WORKBENCH_DECISIONS.includes(
      normalized as
        (typeof INDIA_GST_WORKBENCH_DECISIONS)[number],
    )
  ) {
    return normalized as
      IndiaGstReviewDecisionInput["decision"];
  }

  return undefined;
}

export async function parseReviewWorkbook(
  workbookPath: string,
): Promise<ParsedReviewWorkbookDecisions> {
  const workbook =
    new ExcelJS.Workbook();

  await workbook.xlsx.readFile(
    workbookPath,
  );

  const sheet =
    workbook.getWorksheet(
      "Review Workbench",
    );

  if (!sheet) {
    throw new Error(
      'Workbook does not contain the required "Review Workbench" sheet.',
    );
  }

  const decisions:
    ParsedReviewWorkbookDecisions["decisions"] =
      [];
  const issues:
    ParsedReviewWorkbookDecisions["issues"] =
      [];
  let skippedBlankDecisionCount = 0;

  for (
    let rowNumber = 3;
    rowNumber <= sheet.rowCount;
    rowNumber += 1
  ) {
    const row =
      sheet.getRow(rowNumber);
    const reviewItemId =
      cellText(row.getCell(1));
    const decisionText =
      cellText(row.getCell(20));

    if (!reviewItemId) {
      continue;
    }

    if (!decisionText) {
      skippedBlankDecisionCount += 1;
      continue;
    }

    const decision =
      parseDecision(decisionText);

    if (!decision) {
      issues.push({
        severity: "ERROR",
        code:
          "INVALID_WORKBOOK_DECISION",
        message:
          `Invalid decision "${decisionText}".`,
        rowNumber,
        reviewItemId,
      });
      continue;
    }

    const reviewerId =
      cellText(row.getCell(21));
    const reviewedAt =
      reviewedAtText(
        row.getCell(22),
        workbook.properties
          .date1904 === true,
      );
    const reason =
      cellText(row.getCell(23));
    const legalNote =
      cellText(row.getCell(24));
    const decisionReference =
      cellText(row.getCell(25));

    if (!reviewerId) {
      issues.push({
        severity: "ERROR",
        code:
          "WORKBOOK_REVIEWER_REQUIRED",
        message:
          "Reviewer ID is required for a decision.",
        rowNumber,
        reviewItemId,
      });
    }

    if (
      !reviewedAt ||
      Number.isNaN(
        Date.parse(reviewedAt),
      )
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "WORKBOOK_REVIEWED_AT_INVALID",
        message:
          "Reviewed At must be a valid ISO date-time.",
        rowNumber,
        reviewItemId,
      });
    }

    if (!reason) {
      issues.push({
        severity: "ERROR",
        code:
          "WORKBOOK_DECISION_REASON_REQUIRED",
        message:
          "Decision Reason is required.",
        rowNumber,
        reviewItemId,
      });
    }

    decisions.push({
      rowNumber,
      decision: {
        reviewItemId,
        decision,
        reviewerId,
        reviewedAt,
        reason,
        ...(legalNote
          ? { legalNote }
          : {}),
        ...(decisionReference
          ? {
              decisionReference,
            }
          : {}),
      },
    });
  }

  return {
    decisions,
    skippedBlankDecisionCount,
    issues,
  };
}

export async function importReviewWorkbook(
  queue: IndiaGstReviewQueue,
  workbookPath: string,
): Promise<IndiaGstReviewWorkbookImportResult> {
  const parsed =
    await parseReviewWorkbook(
      workbookPath,
    );

  let updatedQueue = queue;
  let appliedDecisionCount = 0;
  const issues = [
    ...parsed.issues,
  ];

  if (
    issues.some(
      (issue) =>
        issue.severity === "ERROR",
    )
  ) {
    return {
      valid: false,
      originalPendingCount:
        queue.pendingReviewCount,
      decisionRowCount:
        parsed.decisions.length,
      appliedDecisionCount: 0,
      skippedBlankDecisionCount:
        parsed
          .skippedBlankDecisionCount,
      errorCount:
        issues.filter(
          (issue) =>
            issue.severity ===
            "ERROR",
        ).length,
      warningCount:
        issues.filter(
          (issue) =>
            issue.severity ===
            "WARNING",
        ).length,
      issues,
      updatedQueue: queue,
    };
  }

  for (const item of parsed.decisions) {
    try {
      updatedQueue =
        applyReviewDecision(
          updatedQueue,
          item.decision,
        );
      appliedDecisionCount += 1;
    } catch (error) {
      issues.push({
        severity: "ERROR",
        code:
          "WORKBOOK_DECISION_APPLICATION_FAILED",
        message:
          error instanceof Error
            ? error.message
            : String(error),
        rowNumber: item.rowNumber,
        reviewItemId:
          item.decision
            .reviewItemId,
      });
    }
  }

  const queueIssues =
    validateReviewQueue(
      updatedQueue,
    );

  issues.push(
    ...queueIssues,
  );

  const errorCount =
    issues.filter(
      (issue) =>
        issue.severity === "ERROR",
    ).length;
  const warningCount =
    issues.filter(
      (issue) =>
        issue.severity ===
        "WARNING",
    ).length;

  return {
    valid: errorCount === 0,
    originalPendingCount:
      queue.pendingReviewCount,
    decisionRowCount:
      parsed.decisions.length,
    appliedDecisionCount,
    skippedBlankDecisionCount:
      parsed
        .skippedBlankDecisionCount,
    errorCount,
    warningCount,
    issues,
    updatedQueue,
  };
}
