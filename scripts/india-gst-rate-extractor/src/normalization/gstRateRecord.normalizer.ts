import type {
  IndiaGstNormalizationIssue,
  IndiaGstNormalizationResult,
  IndiaGstNormalizedImportRecord,
  IndiaGstNormalizedRecordMetadata,
} from "../contracts/indiaGstNormalizedImportRecord.types.js";
import type {
  IndiaGstStatutorySourceDataset,
  IndiaGstStatutorySourceRecord,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";
import { buildComponentRates } from "./gstComponentRate.builder.js";
import {
  INDIA_GST_ANY_CHAPTER_CODE,
  resolveMatchScope,
} from "./matchScope.resolver.js";
import { buildNormalizedProvenance } from "./provenance.builder.js";

export interface NormalizeDatasetOptions {
  canonicalSourceFile: string;
}

function uniqueStrings(
  values: string[],
): string[] {
  return [...new Set(values)];
}

function isAnyChapterRecord(
  source: IndiaGstStatutorySourceRecord,
): boolean {
  return (
    source.classificationExpression
      .expressionType === "ANY_CHAPTER"
  );
}

function normalizableCodes(
  source: IndiaGstStatutorySourceRecord,
): string[] {
  if (isAnyChapterRecord(source)) {
    return [
      INDIA_GST_ANY_CHAPTER_CODE,
    ];
  }

  return source.classificationExpression
    .includedCodes;
}

function buildSafetyMetadata(
  source: IndiaGstStatutorySourceRecord,
  baseMetadata:
    IndiaGstNormalizedRecordMetadata,
  wildcard: boolean,
): IndiaGstNormalizedRecordMetadata {
  const manualReviewRequired =
    wildcard ||
    source.extraction
      .manualReviewRequired ||
    !source.legalConditions
      .machineResolvable;

  const automaticActivationAllowed =
    !manualReviewRequired &&
    !wildcard;

  const manualReviewReasons =
    uniqueStrings([
      ...source.extraction
        .manualReviewReasons,
      ...(wildcard
        ? [
            "Any Chapter wildcard rules require explicit legal review and description/condition matching.",
          ]
        : []),
      ...(!source.legalConditions
        .machineResolvable
        ? [
            "Legal conditions are not fully machine resolvable.",
          ]
        : []),
    ]);

  return {
    ...baseMetadata,
    manualReviewRequired,
    manualReviewReasons,
    automaticActivationAllowed,
  };
}

export function normalizeStatutoryDataset(
  dataset: IndiaGstStatutorySourceDataset,
  options: NormalizeDatasetOptions,
): IndiaGstNormalizationResult {
  const records: IndiaGstNormalizedImportRecord[] =
    [];
  const issues: IndiaGstNormalizationIssue[] =
    [];
  let rejectedSourceRecordCount = 0;

  dataset.records.forEach(
    (source, sourceRecordIndex) => {
      const wildcard =
        isAnyChapterRecord(source);
      const codes =
        normalizableCodes(source);

      if (codes.length === 0) {
        rejectedSourceRecordCount += 1;
        issues.push({
          severity: "ERROR",
          code: "NO_NORMALIZABLE_CODE",
          message:
            "Source record contains no safely normalizable classification code.",
          sourceRecordId:
            source.sourceRecordId,
          sourceRecordIndex,
          field:
            "classificationExpression.includedCodes",
        });
        return;
      }

      if (
        source.classificationExpression
          .expressionType ===
          "CODE_WITH_EXCEPTIONS"
      ) {
        issues.push({
          severity: "WARNING",
          code:
            "CLASSIFICATION_EXCEPTIONS_PRESENT",
          message:
            "Prefix record retains exclusions in provenance and requires determination-layer support or manual review.",
          sourceRecordId:
            source.sourceRecordId,
          sourceRecordIndex,
        });
      }

      const totalGstRate =
        source.legalTreatment.totalGstRate;

      if (
        totalGstRate === null ||
        totalGstRate === undefined
      ) {
        rejectedSourceRecordCount += 1;
        issues.push({
          severity: "ERROR",
          code: "TOTAL_GST_RATE_REQUIRED",
          message:
            "A normalized import record requires an explicit total GST rate.",
          sourceRecordId:
            source.sourceRecordId,
          sourceRecordIndex,
          field:
            "legalTreatment.totalGstRate",
        });
        return;
      }

      const generatedComponents =
        buildComponentRates(totalGstRate);
      const expansionCount = codes.length;

      codes.forEach(
        (
          classificationCode,
          expansionIndex,
        ) => {
          const componentRates = {
            totalGstRate,
            cgstRate:
              source.legalTreatment
                .cgstRate ??
              generatedComponents.cgstRate,
            sgstRate:
              source.legalTreatment
                .sgstRate ??
              generatedComponents.sgstRate,
            igstRate:
              source.legalTreatment
                .igstRate ??
              generatedComponents.igstRate,
            utgstRate:
              source.legalTreatment
                .utgstRate,
          };

          const provenance =
            buildNormalizedProvenance(
              source,
              options.canonicalSourceFile,
              sourceRecordIndex,
              expansionIndex,
              expansionCount,
            );

          const metadata =
            buildSafetyMetadata(
              source,
              provenance,
              wildcard,
            );

          const record:
            IndiaGstNormalizedImportRecord =
            {
              classificationSystem:
                source.classificationSystem,
              classificationCode,
              matchScope: resolveMatchScope(
                classificationCode,
                source.classificationExpression,
              ),
              automaticActivationAllowed:
                metadata
                  .automaticActivationAllowed,
              rateEntryType:
                source.legalTreatment
                  .rateEntryType,
              taxability:
                source.legalTreatment
                  .taxability,
              totalGstRate:
                componentRates.totalGstRate,
              reverseChargeApplicable:
                source.legalTreatment
                  .reverseChargeApplicable ??
                false,
              notificationNumber:
                source.notification
                  .notificationNumber,
              notificationDate:
                source.notification
                  .notificationDate,
              notificationSerialNumber:
                source.notification
                  .notificationSerialNumber,
              notificationEntryDescription:
                source.notification
                  .notificationEntryDescription,
              ...(source.legalConditions
                .conditionExpression !==
                  undefined &&
              source.legalConditions
                .conditionExpression !== null
                ? {
                    conditionExpression:
                      source.legalConditions
                        .conditionExpression,
                  }
                : {}),
              requiredConditions:
                source.legalConditions
                  .requiredConditions,
              excludedConditions:
                source.legalConditions
                  .excludedConditions,
              effectiveFrom:
                source.effectivePeriod
                  .effectiveFrom,
              sourceNote:
                source.rawSourceText,
              metadata,
            };

          for (
            const [key, value] of
              Object.entries(
                componentRates,
              )
          ) {
            if (
              key !== "totalGstRate" &&
              value !== undefined
            ) {
              (
                record as unknown as
                  Record<string, unknown>
              )[key] = value;
            }
          }

          const optionalTreatment = {
            cessRate:
              source.legalTreatment
                .cessRate,
            cessAmount:
              source.legalTreatment
                .cessAmount,
            cessUnitCode:
              source.legalTreatment
                .cessUnitCode,
            cessCalculationBasis:
              source.legalTreatment
                .cessCalculationBasis,
            reverseChargeCategory:
              source.legalTreatment
                .reverseChargeCategory,
            inputTaxCreditAllowed:
              source.legalTreatment
                .inputTaxCreditAllowed,
          };

          for (
            const [key, value] of
              Object.entries(
                optionalTreatment,
              )
          ) {
            if (
              value !== undefined &&
              value !== null
            ) {
              (
                record as unknown as
                  Record<string, unknown>
              )[key] = value;
            }
          }

          if (
            source.schedule?.scheduleCode
          ) {
            record.scheduleCode =
              source.schedule
                .scheduleCode;
          }

          if (
            source.schedule?.scheduleName
          ) {
            record.scheduleName =
              source.schedule
                .scheduleName;
          }

          records.push(record);
        },
      );
    },
  );

  return {
    valid:
      !issues.some(
        (issue) =>
          issue.severity === "ERROR",
      ),
    sourceRecordCount:
      dataset.records.length,
    normalizedRecordCount:
      records.length,
    rejectedSourceRecordCount,
    warningCount:
      issues.filter(
        (issue) =>
          issue.severity ===
          "WARNING",
      ).length,
    records,
    issues,
  };
}
