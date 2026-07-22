import {
  mapIndiaClassificationSourceRecord,
} from "./indiaClassificationRecord.mapper";

import {
  mergeColumnMapping,
} from "./indiaClassificationSourceAdapter.utils";

import type {
  IndiaClassificationJsonEnvelope,
  IndiaClassificationSourceAdapter,
  IndiaClassificationSourceParseInput,
  IndiaClassificationSourceParseResult,
} from "./indiaClassificationSourceAdapter.types";

import type {
  IndiaClassificationSourceRecord,
} from "../indiaClassificationDataset.types";

export class IndiaClassificationJsonAdapter
  implements IndiaClassificationSourceAdapter
{
  readonly format = "JSON" as const;

  parse(
    input: IndiaClassificationSourceParseInput,
  ): IndiaClassificationSourceParseResult {
    let parsed: unknown;

    try {
      parsed = JSON.parse(input.content);
    } catch (error) {
      return {
        valid: false,
        sourceRowCount: 0,
        acceptedRowCount: 0,
        rejectedRowCount: 0,
        issues: [
          {
            severity: "ERROR",
            code: "JSON_PARSE_FAILED",
            message:
              error instanceof Error
                ? error.message
                : "Unable to parse JSON source.",
          },
        ],
        dataset: null,
        rejectedRecords: [],
      };
    }

    const envelope:
      IndiaClassificationJsonEnvelope =
      Array.isArray(parsed)
        ? { records: parsed }
        : (parsed as IndiaClassificationJsonEnvelope);

    if (!Array.isArray(envelope.records)) {
      return {
        valid: false,
        sourceRowCount: 0,
        acceptedRowCount: 0,
        rejectedRowCount: 0,
        issues: [
          {
            severity: "ERROR",
            code: "JSON_RECORDS_REQUIRED",
            message:
              "JSON source must be an array or contain a records array.",
          },
        ],
        dataset: null,
        rejectedRecords: [],
      };
    }

    const mapping = mergeColumnMapping(
      input.mapping,
    );
    const issues:
      IndiaClassificationSourceParseResult["issues"] =
        [];
    const records: IndiaClassificationSourceRecord[] = [];
    const rejectedRecords:
      IndiaClassificationSourceParseResult["rejectedRecords"] =
        [];

    envelope.records.forEach(
      (row, index) => {
        const rowNumber = index + 1;

        if (
          !row ||
          typeof row !== "object"
        ) {
          const rowIssues = [
            {
              severity:
                "ERROR" as const,
              code: "JSON_RECORD_INVALID",
              message:
                "JSON record must be an object.",
              rowNumber,
            },
          ];

          issues.push(...rowIssues);
          rejectedRecords.push({
            rowNumber,
            raw: {
              value: row,
            },
            issues: rowIssues,
          });
          return;
        }

        const mapped =
          mapIndiaClassificationSourceRecord(
            row as Record<
              string,
              unknown
            >,
            rowNumber,
            mapping,
          );

        issues.push(...mapped.issues);

        if (mapped.record) {
          records.push(mapped.record);
        } else {
          rejectedRecords.push({
            rowNumber,
            raw: row as Record<
              string,
              unknown
            >,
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
        envelope.records.length,
      acceptedRowCount:
        records.length,
      rejectedRowCount:
        rejectedRecords.length,
      issues,
      rejectedRecords,
      dataset: {
        ...input.context,
        metadata: {
          ...(input.context.metadata ??
            {}),
          ...(envelope.metadata ?? {}),
        },
        records,
      },
    };
  }
}
