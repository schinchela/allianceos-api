import ExcelJS from "exceljs";
import type {
  IndiaGstReviewQueue,
} from "../contracts/indiaGstReviewResolution.types.js";
import {
  REVIEW_WORKBENCH_COLUMNS,
  REVIEW_WORKBENCH_EDITABLE_KEYS,
} from "./reviewWorkbench.columns.js";
import {
  mapReviewQueueToWorkbenchRows,
} from "./reviewWorkbench.mapper.js";

const TITLE_FILL = "17365D";
const HEADER_FILL = "244A7C";
const EDITABLE_FILL = "FFF2CC";
const LOCKED_FILL = "E7EEF7";
const ANY_CHAPTER_FILL = "FCE4D6";
const WHITE = "FFFFFF";
const BORDER = "B8C4D6";

function applyThinBorder(
  cell: ExcelJS.Cell,
): void {
  cell.border = {
    top: {
      style: "thin",
      color: { argb: BORDER },
    },
    left: {
      style: "thin",
      color: { argb: BORDER },
    },
    bottom: {
      style: "thin",
      color: { argb: BORDER },
    },
    right: {
      style: "thin",
      color: { argb: BORDER },
    },
  };
}

function addInstructionsSheet(
  workbook: ExcelJS.Workbook,
  queue: IndiaGstReviewQueue,
): void {
  const sheet =
    workbook.addWorksheet(
      "Instructions",
      {
        views: [
          {
            showGridLines: false,
          },
        ],
      },
    );

  sheet.columns = [
    { width: 4 },
    { width: 30 },
    { width: 85 },
  ];

  sheet.mergeCells("B2:C2");
  const title = sheet.getCell("B2");
  title.value =
    "India GST Rate Review Workbench";
  title.font = {
    bold: true,
    size: 18,
    color: { argb: WHITE },
  };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: TITLE_FILL },
  };
  title.alignment = {
    vertical: "middle",
  };
  sheet.getRow(2).height = 34;

  const rows = [
    [
      "Review Queue",
      queue.reviewQueueId,
    ],
    [
      "Source Version",
      queue.sourceVersion,
    ],
    [
      "Law Version",
      queue.lawVersion,
    ],
    [
      "Pending Items",
      queue.pendingReviewCount,
    ],
    [
      "Purpose",
      "Enter reviewer decisions only in the yellow columns of the Review Workbench sheet.",
    ],
    [
      "Permitted Decisions",
      "APPROVED, REJECTED, NEEDS_CORRECTION",
    ],
    [
      "Mandatory Fields",
      "For every decision: Reviewer ID, Reviewed At, and Decision Reason.",
    ],
    [
      "Any Chapter Approval",
      "APPROVED requires a detailed Legal Note for every Any Chapter record.",
    ],
    [
      "Blank Decision",
      "Rows with no Proposed Decision are skipped and remain pending.",
    ],
    [
      "Immutability",
      "The importer rejects decisions for review items that are no longer PENDING_REVIEW.",
    ],
    [
      "Safety",
      "This workbook does not activate GST rates or write to live GST rate tables.",
    ],
  ];

  rows.forEach((row, index) => {
    const excelRow = sheet.getRow(
      index + 4,
    );
    excelRow.values = [
      "",
      row[0],
      row[1],
    ];
    excelRow.getCell(2).font = {
      bold: true,
      color: {
        argb: TITLE_FILL,
      },
    };
    excelRow.getCell(3).alignment = {
      wrapText: true,
      vertical: "top",
    };
    excelRow.height = 28;
  });

  sheet.getCell("B17").value =
    "Workflow";
  sheet.getCell("B17").font = {
    bold: true,
    size: 13,
    color: { argb: TITLE_FILL },
  };

  const steps = [
    "1. Filter and review each statutory record.",
    "2. Enter a decision and the mandatory reviewer fields.",
    "3. Save the workbook without changing sheet names or protected columns.",
    "4. Import through the controlled review-workbook CLI.",
    "5. Build an activation candidate only after the queue is fully resolved.",
  ];

  steps.forEach((step, index) => {
    sheet.getCell(
      `C${17 + index}`,
    ).value = step;
  });

  sheet.protect(
    "arthavya-review-workbench",
    {
      selectLockedCells: true,
      selectUnlockedCells: true,
      formatColumns: false,
      formatRows: false,
      insertRows: false,
      deleteRows: false,
      sort: true,
      autoFilter: true,
    },
  );
}

function addSummarySheet(
  workbook: ExcelJS.Workbook,
  queue: IndiaGstReviewQueue,
): void {
  const sheet =
    workbook.addWorksheet(
      "Summary",
      {
        views: [
          {
            showGridLines: false,
          },
        ],
      },
    );

  sheet.columns = [
    { width: 4 },
    { width: 32 },
    { width: 18 },
  ];

  sheet.mergeCells("B2:C2");
  sheet.getCell("B2").value =
    "Review Queue Summary";
  sheet.getCell("B2").font = {
    bold: true,
    size: 17,
    color: { argb: WHITE },
  };
  sheet.getCell("B2").fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: TITLE_FILL },
  };
  sheet.getRow(2).height = 32;

  const summaryRows = [
    [
      "Total Review Items",
      queue.totalReviewItemCount,
    ],
    [
      "Pending Review",
      queue.pendingReviewCount,
    ],
    [
      "Approved",
      queue.approvedCount,
    ],
    [
      "Rejected",
      queue.rejectedCount,
    ],
    [
      "Needs Correction",
      queue.needsCorrectionCount,
    ],
    [
      "Any Chapter Items",
      queue.items.filter(
        (item) =>
          item.anyChapterRule,
      ).length,
    ],
  ];

  summaryRows.forEach(
    ([label, value], index) => {
      const row = sheet.getRow(
        index + 4,
      );
      row.values = [
        "",
        label,
        value,
      ];
      row.getCell(2).font = {
        bold: true,
      };
      row.getCell(3).font = {
        bold: true,
        size: 13,
      };
      row.getCell(2).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: LOCKED_FILL,
        },
      };
      row.getCell(3).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb: EDITABLE_FILL,
        },
      };
      applyThinBorder(row.getCell(2));
      applyThinBorder(row.getCell(3));
      row.height = 25;
    },
  );

  sheet.getCell("B12").value =
    "Decision Completion";
  sheet.getCell("B12").font = {
    bold: true,
    color: { argb: TITLE_FILL },
  };
  sheet.getCell("C12").value = {
    formula:
      'COUNTIF(\'Review Workbench\'!T:T,"<>")',
  };
  sheet.getCell("C12").numFmt =
    "0";
}

function addListsSheet(
  workbook: ExcelJS.Workbook,
): void {
  const sheet =
    workbook.addWorksheet(
      "Lists",
      {
        state: "veryHidden",
      },
    );

  sheet.getCell("A1").value =
    "Decisions";
  sheet.getCell("A2").value =
    "APPROVED";
  sheet.getCell("A3").value =
    "REJECTED";
  sheet.getCell("A4").value =
    "NEEDS_CORRECTION";
}

function addWorkbenchSheet(
  workbook: ExcelJS.Workbook,
  queue: IndiaGstReviewQueue,
): void {
  const sheet =
    workbook.addWorksheet(
      "Review Workbench",
      {
        views: [
          {
            state: "frozen",
            xSplit: 2,
            ySplit: 2,
            topLeftCell: "C3",
            showGridLines: false,
          },
        ],
      },
    );

  const rows =
    mapReviewQueueToWorkbenchRows(
      queue,
    );

  sheet.mergeCells(
    1,
    1,
    1,
    REVIEW_WORKBENCH_COLUMNS.length,
  );
  const title =
    sheet.getCell(1, 1);
  title.value =
    `India GST Review Workbench — ${queue.sourceVersion}`;
  title.font = {
    bold: true,
    size: 16,
    color: { argb: WHITE },
  };
  title.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: TITLE_FILL },
  };
  title.alignment = {
    vertical: "middle",
  };
  sheet.getRow(1).height = 32;

  sheet.columns =
    REVIEW_WORKBENCH_COLUMNS.map(
      (column) => ({
        key: column.key,
        width: column.width,
      }),
    );

  const headerRow =
    sheet.getRow(2);
  headerRow.values =
    REVIEW_WORKBENCH_COLUMNS.map(
      (column) =>
        column.header,
    );
  headerRow.height = 34;

  headerRow.eachCell(
    (cell, columnNumber) => {
      const column =
        REVIEW_WORKBENCH_COLUMNS[
          columnNumber - 1
        ];
      cell.font = {
        bold: true,
        color: { argb: WHITE },
      };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: {
          argb:
            column &&
            REVIEW_WORKBENCH_EDITABLE_KEYS.has(
              column.key,
            )
              ? "A67C00"
              : HEADER_FILL,
        },
      };
      cell.alignment = {
        wrapText: true,
        vertical: "middle",
        horizontal: "center",
      };
      applyThinBorder(cell);
    },
  );

  rows.forEach((rowData) => {
    const row =
      sheet.addRow(rowData);
    row.height = 52;

    REVIEW_WORKBENCH_COLUMNS.forEach(
      (column, index) => {
        const cell =
          row.getCell(index + 1);
        const editable =
          REVIEW_WORKBENCH_EDITABLE_KEYS.has(
            column.key,
          );

        cell.protection = {
          locked: !editable,
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb: editable
              ? EDITABLE_FILL
              : rowData.anyChapterRule
              ? ANY_CHAPTER_FILL
              : LOCKED_FILL,
          },
        };
        cell.alignment = {
          vertical: "top",
          wrapText: true,
        };
        applyThinBorder(cell);
      });

    row.getCell(10).numFmt =
      "0.###";
    row.getCell(11).numFmt =
      "0.###";
    row.getCell(12).numFmt =
      "0.###";
    row.getCell(13).numFmt =
      "0.###";
  });

  const lastRow =
    Math.max(3, sheet.rowCount);

  sheet.autoFilter = {
    from: {
      row: 2,
      column: 1,
    },
    to: {
      row: lastRow,
      column:
        REVIEW_WORKBENCH_COLUMNS.length,
    },
  };

  sheet.getColumn(20).eachCell(
    {
      includeEmpty: true,
    },
    (cell, rowNumber) => {
      if (rowNumber >= 3) {
        cell.dataValidation = {
          type: "list",
          allowBlank: true,
          formulae: [
            "Lists!$A$2:$A$4",
          ],
          showErrorMessage: true,
          errorStyle: "stop",
          errorTitle:
            "Invalid decision",
          error:
            "Select APPROVED, REJECTED or NEEDS_CORRECTION.",
        };
      }
    },
  );

  sheet.addConditionalFormatting({
    ref: `T3:T${lastRow}`,
    rules: [
      {
        type: "expression",
        priority: 1,
        formulae: [
          'T3="APPROVED"',
        ],
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: {
              argb: "C6EFCE",
            },
            fgColor: {
              argb: "C6EFCE",
            },
          },
          font: {
            color: {
              argb: "006100",
            },
          },
        },
      },
      {
        type: "expression",
        priority: 2,
        formulae: [
          'T3="REJECTED"',
        ],
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: {
              argb: "FFC7CE",
            },
            fgColor: {
              argb: "FFC7CE",
            },
          },
          font: {
            color: {
              argb: "9C0006",
            },
          },
        },
      },
      {
        type: "expression",
        priority: 3,
        formulae: [
          'T3="NEEDS_CORRECTION"',
        ],
        style: {
          fill: {
            type: "pattern",
            pattern: "solid",
            bgColor: {
              argb: "FFEB9C",
            },
            fgColor: {
              argb: "FFEB9C",
            },
          },
          font: {
            color: {
              argb: "9C6500",
            },
          },
        },
      },
    ],
  });

  sheet.protect(
    "arthavya-review-workbench",
    {
      selectLockedCells: true,
      selectUnlockedCells: true,
      formatColumns: false,
      formatRows: false,
      insertRows: false,
      deleteRows: false,
      sort: true,
      autoFilter: true,
    },
  );
}

export async function exportReviewWorkbench(
  queue: IndiaGstReviewQueue,
  outputPath: string,
): Promise<void> {
  const workbook =
    new ExcelJS.Workbook();

  workbook.creator =
    "Arthavya GST Statutory Toolkit";
  workbook.created = new Date();
  workbook.modified = new Date();
  workbook.properties.date1904 =
    false;

  addInstructionsSheet(
    workbook,
    queue,
  );
  addSummarySheet(
    workbook,
    queue,
  );
  addWorkbenchSheet(
    workbook,
    queue,
  );
  addListsSheet(workbook);

  await workbook.xlsx.writeFile(
    outputPath,
  );
}
