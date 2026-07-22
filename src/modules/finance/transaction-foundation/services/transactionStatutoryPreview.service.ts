import {
  ClassificationCatalogueService,
  ClassificationRateService,
  D1ClassificationCatalogueRepository,
  D1ClassificationRateRepository,
  IndiaGstStatutoryDeterminationAdapter,
} from "../../compliance-engine/legislative-data-platform";

import type {
  TransactionStatutoryLinePreview,
  TransactionStatutoryPreview,
  TransactionStatutoryPreviewInput,
} from "../entities/transactionStatutoryPreview.types";

export interface TrustedTransactionStatutorySnapshotLine {
  lineNumber: number;
  classificationSystem: "HSN" | "SAC";
  requestedClassificationCode: string;
  description: string;
  status: "DETERMINED";
  totalRate: number;
  components: Array<{
    componentCode:
      | "CGST"
      | "SGST"
      | "IGST"
      | "UTGST"
      | "CESS";
    rate: number | null;
  }>;
  providerCode: "INDIA_GST";
  activationId: string | null;
  sourceRecordId: string | null;
  notificationNumber: string | null;
  notificationDate: string | null;
  notificationSerialNumber: string | null;
  scheduleCode: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  warnings: string[];
  missingFacts: string[];
  explanation: string;
}

export interface TrustedTransactionStatutorySnapshot {
  schemaVersion: "1.0";
  jurisdictionCode: "IN";
  taxRegimeCode: "GST";
  determinedAt: string;
  invoiceDate: string;
  supplyType:
    | "INTRA_STATE"
    | "INTER_STATE"
    | "UNION_TERRITORY";
  status: "DETERMINED";
  lines:
    TrustedTransactionStatutorySnapshotLine[];
}

export class TransactionStatutoryPreviewService {
  private readonly adapter:
    IndiaGstStatutoryDeterminationAdapter;

  public constructor(
    db: D1Database,
  ) {
    const classificationRepository =
      new D1ClassificationCatalogueRepository(
        db,
      );

    const rateRepository =
      new D1ClassificationRateRepository(
        db,
      );

    this.adapter =
      new IndiaGstStatutoryDeterminationAdapter(
        new ClassificationCatalogueService(
          classificationRepository,
        ),
        new ClassificationRateService(
          rateRepository,
        ),
      );
  }

  public previewFromTrustedSnapshot(
    input: TransactionStatutoryPreviewInput,
    trusted:
      TrustedTransactionStatutorySnapshot,
  ): TransactionStatutoryPreview {
    if (
      trusted.schemaVersion !==
        "1.0" ||
      trusted.jurisdictionCode !==
        "IN" ||
      trusted.taxRegimeCode !==
        "GST" ||
      trusted.status !==
        "DETERMINED"
    ) {
      throw new Error(
        "The trusted transaction statutory snapshot is invalid.",
      );
    }

    if (
      trusted.invoiceDate !==
      input.transactionDate
    ) {
      throw new Error(
        "The trusted statutory snapshot transaction date does not match the document.",
      );
    }

    const trustedByLineNumber =
      new Map(
        trusted.lines.map(
          (line) => [
            line.lineNumber,
            line,
          ],
        ),
      );

    const lines:
      TransactionStatutoryLinePreview[] =
      input.lines.map((line) => {
        if (
          line.itemType !==
            "GOODS" &&
          line.itemType !==
            "SERVICE"
        ) {
          return {
            lineId:
              line.lineId,
            lineNumber:
              line.lineNumber,
            description:
              line.description,
            classificationSystem:
              null,
            classificationCode:
              line.classificationCode ??
              null,
            status:
              "NOT_APPLICABLE",
            determination:
              null,
            warnings: [],
          };
        }

        const stored =
          trustedByLineNumber.get(
            line.lineNumber,
          );

        if (!stored) {
          return {
            lineId:
              line.lineId,
            lineNumber:
              line.lineNumber,
            description:
              line.description,
            classificationSystem:
              line.itemType ===
                "SERVICE"
                ? "SAC"
                : "HSN",
            classificationCode:
              line.classificationCode ??
              null,
            status:
              "FAILED",
            determination:
              null,
            warnings: [
              "A trusted GST determination is missing for this transaction line.",
            ],
          };
        }

        const requestedCode =
          line.classificationCode
            ?.trim() ??
          "";

        if (
          requestedCode !==
          stored
            .requestedClassificationCode
        ) {
          return {
            lineId:
              line.lineId,
            lineNumber:
              line.lineNumber,
            description:
              line.description,
            classificationSystem:
              stored
                .classificationSystem,
            classificationCode:
              requestedCode ||
              null,
            status:
              "FAILED",
            determination:
              null,
            warnings: [
              "The trusted GST classification does not match the transaction line.",
            ],
          };
        }

        if (
          stored.status !==
            "DETERMINED" ||
          stored.missingFacts.length >
            0
        ) {
          return {
            lineId:
              line.lineId,
            lineNumber:
              line.lineNumber,
            description:
              line.description,
            classificationSystem:
              stored
                .classificationSystem,
            classificationCode:
              requestedCode,
            status:
              "MANUAL_REVIEW",
            determination:
              null,
            warnings: [
              ...stored.warnings,
              ...stored.missingFacts.map(
                (fact) =>
                  `Missing fact: ${fact}`,
              ),
            ],
          };
        }

        const rate = (
          componentCode:
            | "CGST"
            | "SGST"
            | "IGST"
            | "UTGST",
        ): number =>
          stored.components.find(
            (component) =>
              component.componentCode ===
              componentCode,
          )?.rate ?? 0;

        const cess =
          stored.components.find(
            (component) =>
              component.componentCode ===
              "CESS",
          )?.rate ?? null;

        const sourceRecordId =
          stored.sourceRecordId ??
          `trusted:${stored.lineNumber}`;

        const notificationNumber =
          stored.notificationNumber ??
          "TRUSTED_GST_SNAPSHOT";

        const effectiveFrom =
          stored.effectiveFrom ??
          input.transactionDate;

        const snapshot = {
          providerCode:
            "INDIA_GST" as const,
          countryCode: "IN" as const,
          lawCode:
            "INDIA_GST" as const,
          lawVersion:
            input.lawVersion ??
            "2017",
          transactionDate:
            input.transactionDate,
          classificationSystem:
            stored
              .classificationSystem,
          requestedClassificationCode:
            stored
              .requestedClassificationCode,
          resolvedClassificationId:
            sourceRecordId,
          resolvedClassificationCode:
            stored
              .requestedClassificationCode,
          resolvedClassificationDescription:
            stored.description,
          resolvedClassificationEffectiveFrom:
            effectiveFrom,
          resolvedClassificationEffectiveTo:
            stored.effectiveTo,
          selectedRateId:
            sourceRecordId,
          selectedRateEffectiveFrom:
            effectiveFrom,
          selectedRateEffectiveTo:
            stored.effectiveTo,
          taxability:
            "TAXABLE" as const,
          rateEntryType:
            "STANDARD" as const,
          totalGstRate:
            stored.totalRate,
          cgstRate:
            rate("CGST"),
          sgstRate:
            rate("SGST"),
          igstRate:
            rate("IGST"),
          utgstRate:
            rate("UTGST"),
          cessRate:
            cess,
          cessAmount:
            null,
          cessUnitCode:
            null,
          cessCalculationBasis:
            null,
          reverseChargeApplicable:
            line
              .reverseChargeApplicable ??
            false,
          reverseChargeCategory:
            null,
          inputTaxCreditAllowed:
            null,
          notificationNumber,
          notificationDate:
            stored.notificationDate,
          notificationSerialNumber:
            stored
              .notificationSerialNumber,
          determinedAt:
            trusted.determinedAt,
          determinationVersion:
            "1.0" as const,
        };

        return {
          lineId:
            line.lineId,
          lineNumber:
            line.lineNumber,
          description:
            line.description,
          classificationSystem:
            stored
              .classificationSystem,
          classificationCode:
            requestedCode,
          status:
            "DETERMINED",
          determination: {
            success: true,
            classification:
              null,
            selectedTreatment:
              null,
            candidates: [],
            issues: [],
            ambiguous: false,
            requiresManualReview:
              false,
            snapshot,
          },
          warnings:
            stored.warnings,
        };
      });

    const determinedLineCount =
      lines.filter(
        (line) =>
          line.status ===
          "DETERMINED",
      ).length;
    const manualReviewLineCount =
      lines.filter(
        (line) =>
          line.status ===
          "MANUAL_REVIEW",
      ).length;
    const failedLineCount =
      lines.filter(
        (line) =>
          line.status ===
          "FAILED",
      ).length;

    return {
      documentType:
        input.documentType,
      documentId:
        input.documentId,
      transactionDate:
        input.transactionDate,
      providerCode:
        "INDIA_GST",
      lawCode:
        "INDIA_GST",
      lawVersion:
        input.lawVersion ??
        "2017",
      lineCount:
        input.lines.length,
      determinedLineCount,
      manualReviewLineCount,
      failedLineCount,
      blocking:
        manualReviewLineCount > 0 ||
        failedLineCount > 0,
      lines,
    };
  }

  public async preview(
    input: TransactionStatutoryPreviewInput,
  ): Promise<TransactionStatutoryPreview> {
    const lawVersion =
      input.lawVersion ?? "2017";

    const lines:
      TransactionStatutoryLinePreview[] =
      [];

    for (const line of input.lines) {
      if (
        line.itemType !== "GOODS" &&
        line.itemType !== "SERVICE"
      ) {
        lines.push({
          lineId: line.lineId,
          lineNumber: line.lineNumber,
          description: line.description,
          classificationSystem: null,
          classificationCode:
            line.classificationCode ??
            null,
          status: "NOT_APPLICABLE",
          determination: null,
          warnings: [],
        });
        continue;
      }

      const classificationSystem =
        line.itemType === "SERVICE"
          ? "SAC"
          : "HSN";

      const classificationCode =
        line.classificationCode?.trim() ??
        "";

      if (!classificationCode) {
        lines.push({
          lineId: line.lineId,
          lineNumber: line.lineNumber,
          description: line.description,
          classificationSystem,
          classificationCode: null,
          status: "FAILED",
          determination: null,
          warnings: [
            "HSN/SAC classification code is required.",
          ],
        });
        continue;
      }

      try {
        const determination =
          await this.adapter.determine({
            classificationSystem,
            classificationCode,
            transactionDate:
              input.transactionDate,
            lawVersion,
            supplyType:
              input.supplyType ===
                "OUTSIDE_SCOPE"
                ? "UNKNOWN"
                : input.supplyType ??
                  "UNKNOWN",
            reverseChargeContext:
              line.reverseChargeApplicable
                ? "REVERSE_CHARGE"
                : "FORWARD_CHARGE",
            includeConditionalRates:
              true,
            conditionContext:
              line.conditionContext ??
              null,
            metadata: {
              documentType:
                input.documentType,
              documentId:
                input.documentId,
              lineId: line.lineId,
              lineNumber:
                line.lineNumber,
            },
          });

        const warnings =
          determination.issues.map(
            (issue) =>
              `${issue.code}: ${issue.message}`,
          );

        lines.push({
          lineId: line.lineId,
          lineNumber: line.lineNumber,
          description: line.description,
          classificationSystem,
          classificationCode,
          status:
            determination.success &&
            !determination.requiresManualReview
              ? "DETERMINED"
              : determination.snapshot
                ? "MANUAL_REVIEW"
                : "FAILED",
          determination,
          warnings,
        });
      } catch (error) {
        lines.push({
          lineId: line.lineId,
          lineNumber: line.lineNumber,
          description: line.description,
          classificationSystem,
          classificationCode,
          status: "FAILED",
          determination: null,
          warnings: [
            error instanceof Error
              ? error.message
              : "Statutory determination failed.",
          ],
        });
      }
    }

    const determinedLineCount =
      lines.filter(
        (line) =>
          line.status === "DETERMINED",
      ).length;

    const manualReviewLineCount =
      lines.filter(
        (line) =>
          line.status ===
          "MANUAL_REVIEW",
      ).length;

    const failedLineCount =
      lines.filter(
        (line) =>
          line.status === "FAILED",
      ).length;

    return {
      documentType:
        input.documentType,
      documentId:
        input.documentId,
      transactionDate:
        input.transactionDate,
      providerCode:
        "INDIA_GST",
      lawCode:
        "INDIA_GST",
      lawVersion,
      lineCount:
        input.lines.length,
      determinedLineCount,
      manualReviewLineCount,
      failedLineCount,
      blocking:
        manualReviewLineCount > 0 ||
        failedLineCount > 0,
      lines,
    };
  }
}
