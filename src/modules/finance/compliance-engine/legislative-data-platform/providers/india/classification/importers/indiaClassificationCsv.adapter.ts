import {
  parseCsvText,
} from "./csvText.parser";

import {
  mapIndiaClassificationSourceRecord,
} from "./indiaClassificationRecord.mapper";

import {
  mergeColumnMapping,
  requiredColumnIssues,
} from "./indiaClassificationSourceAdapter.utils";

import type {
  IndiaClassificationSourceAdapter,
  IndiaClassificationSourceParseInput,
  IndiaClassificationSourceParseResult,
} from "./indiaClassificationSourceAdapter.types";

import type {
  IndiaClassificationSourceRecord,
} from "../indiaClassificationDataset.types";

export class IndiaClassificationCsvAdapter
  implements IndiaClassificationSourceAdapter
{
  readonly format = "CSV" as const;

  parse(
    input: IndiaClassificationSourceParseInput,
  ): IndiaClassificationSourceParseResult {
    const parsed = parseCsvText(
      input.content,
    );

    const mapping = mergeColumnMapping(
      input.mapping,
    );

    const issues = requiredColumnIssues(
      parsed.headers,
      mapping,
    );

    if (
      issues.some(
        (issue) =>
          issue.severity === "ERROR",
      )
    ) {
      return {
        valid: false,
        sourceRowCount:
          parsed.rows.length,
        acceptedRowCount: 0,
        rejectedRowCount:
          parsed.rows.length,
        issues,
        dataset: null,
        rejectedRecords: [],
      };
    }

    const records: IndiaClassificationSourceRecord[] = [];
    const rejectedRecords:
      IndiaClassificationSourceParseResult["rejectedRecords"] =
        [];

    parsed.rows.forEach((row, index) => {
      const rowNumber = index + 2;
      const mapped =
        mapIndiaClassificationSourceRecord(
          row,
          rowNumber,
          mapping,
        );

      issues.push(...mapped.issues);

      if (mapped.record) {
        records.push(mapped.record);
      } else {
        rejectedRecords.push({
          rowNumber,
          raw: row,
          issues: mapped.issues,
        });
      }
    });

    return {
      valid:
        issues.every(
          (issue) =>
            issue.severity !== "ERROR",
        ),
      sourceRowCount:
        parsed.rows.length,
      acceptedRowCount:
        records.length,
      rejectedRowCount:
        rejectedRecords.length,
      issues,
      rejectedRecords,
      dataset: {
        ...input.context,
        records,
      },
    };
  }
}
