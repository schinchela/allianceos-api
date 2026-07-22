import type {
  IndiaGstRateSourceRecord,
} from "../indiaGstRateDataset.types";

import {
  parseCsvText,
} from "./csvText.parser";

import {
  mapIndiaGstRateSourceRecord,
} from "./indiaGstRateRecord.mapper";

import {
  mergeRateColumnMapping,
  requiredRateColumnIssues,
} from "./indiaGstRateSourceAdapter.utils";

import type {
  IndiaGstRateSourceAdapter,
  IndiaGstRateSourceParseInput,
  IndiaGstRateSourceParseResult,
} from "./indiaGstRateSourceAdapter.types";

export class IndiaGstRateCsvAdapter
  implements IndiaGstRateSourceAdapter
{
  readonly format = "CSV" as const;

  parse(
    input: IndiaGstRateSourceParseInput,
  ): IndiaGstRateSourceParseResult {
    const parsed = parseCsvText(
      input.content,
    );

    const mapping =
      mergeRateColumnMapping(
        input.mapping,
      );

    const issues =
      requiredRateColumnIssues(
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

    const records:
      IndiaGstRateSourceRecord[] = [];
    const rejectedRecords:
      IndiaGstRateSourceParseResult["rejectedRecords"] =
        [];

    parsed.rows.forEach(
      (row, index) => {
        const rowNumber = index + 2;
        const mapped =
          mapIndiaGstRateSourceRecord(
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
      },
    );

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
