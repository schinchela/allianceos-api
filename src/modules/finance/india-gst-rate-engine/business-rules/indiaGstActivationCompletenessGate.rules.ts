import type {
  IndiaGstActivationManifest,
  IndiaGstActivationPreflight,
  IndiaGstCoverageAuditRecord,
  IndiaGstActivationPreflightReport,
  IndiaGstActivationPreflightReportScope,
} from "../types/indiaGstRate.types";

function isEffectiveOn(
  effectiveFrom: string | undefined,
  effectiveTo: string | undefined,
  effectiveOn: string,
): boolean {
  return (
    (!effectiveFrom ||
      effectiveFrom <= effectiveOn) &&
    (!effectiveTo ||
      effectiveTo >= effectiveOn)
  );
}

export function auditIndiaGstActivationManifest(
  manifest: IndiaGstActivationManifest,
): IndiaGstActivationPreflight {
  const groups = new Map<
    string,
    {
      classificationSystem: string;
      classificationCode: string;
      records: typeof manifest.records;
    }
  >();

  for (const activationRecord of manifest.records) {
    const record = activationRecord.record;

    if (
      activationRecord.status === "QUARANTINED" ||
      !isEffectiveOn(
        record.effectiveFrom,
        record.effectiveTo,
        manifest.effectiveFrom,
      )
    ) {
      continue;
    }

    const key =
      `${record.classificationSystem}::${record.classificationCode}`;

    const group = groups.get(key) ?? {
      classificationSystem:
        record.classificationSystem,
      classificationCode:
        record.classificationCode,
      records: [],
    };

    group.records.push(
      activationRecord,
    );
    groups.set(key, group);
  }

  const scopes: IndiaGstCoverageAuditRecord[] =
    [...groups.values()].map((group) => {
      const automatic =
        group.records.filter(
          (item) =>
            item.automaticActivationAllowed &&
            item.record
              .automaticActivationAllowed,
        );

      const manualReview =
        group.records.filter((item) =>
          item.record.metadata
            .manualReviewRequired === true,
        );

      const automaticRates = [
        ...new Set(
          automatic.map(
            (item) =>
              item.record.totalGstRate,
          ),
        ),
      ].sort(
        (left, right) =>
          left - right,
      );

      let risk:
        IndiaGstCoverageAuditRecord["risk"] =
          "CLEAR";
      const reasons: string[] = [];

      if (
        group.records.length > 0 &&
        manualReview.length ===
          group.records.length
      ) {
        risk = "ONLY_MANUAL_REVIEW";
        reasons.push(
          "Every effective record at this classification scope requires manual review.",
        );
      } else if (
        automatic.length === 0
      ) {
        risk =
          "NO_AUTOMATIC_FALLBACK";
        reasons.push(
          "No effective record at this classification scope is eligible for automatic determination.",
        );
      } else if (
        automaticRates.length > 1
      ) {
        risk =
          "MULTIPLE_AUTOMATIC_RATES";
        reasons.push(
          "Multiple automatically applicable rates exist at the same classification scope.",
        );
      }

      return {
        classificationSystem:
          group.classificationSystem,
        classificationCode:
          group.classificationCode,
        recordCount:
          group.records.length,
        automaticCandidateCount:
          automatic.length,
        manualReviewCandidateCount:
          manualReview.length,
        taxableCandidateCount:
          group.records.filter(
            (item) =>
              item.record.taxability ===
              "TAXABLE",
          ).length,
        exemptCandidateCount:
          group.records.filter(
            (item) =>
              item.record.taxability ===
              "EXEMPT",
          ).length,
        distinctRateCount:
          new Set(
            group.records.map(
              (item) =>
                item.record.totalGstRate,
            ),
          ).size,
        rates: [
          ...new Set(
            group.records.map(
              (item) =>
                item.record.totalGstRate,
            ),
          ),
        ].sort(
          (left, right) =>
            left - right,
        ),
        sourceRecordIds:
          group.records.map(
            (item) =>
              item.record.metadata
                .sourceRecordId,
          ),
        risk,
        reasons,
      };
    });

  scopes.sort((left, right) => {
    if (
      left.risk === "CLEAR" &&
      right.risk !== "CLEAR"
    ) {
      return 1;
    }

    if (
      left.risk !== "CLEAR" &&
      right.risk === "CLEAR"
    ) {
      return -1;
    }

    return (
      left.classificationSystem.localeCompare(
        right.classificationSystem,
      ) ||
      left.classificationCode.localeCompare(
        right.classificationCode,
      )
    );
  });

  const blockingScopes = scopes.filter(
    (scope) =>
      scope.risk !== "CLEAR",
  );

  return {
    activationId:
      manifest.activationId,
    effectiveOn:
      manifest.effectiveFrom,
    generatedAt:
      new Date().toISOString(),
    passed:
      blockingScopes.length === 0,
    summary: {
      classificationScopeCount:
        scopes.length,
      clearScopeCount:
        scopes.length -
        blockingScopes.length,
      riskScopeCount:
        blockingScopes.length,
      onlyManualReviewCount:
        scopes.filter(
          (scope) =>
            scope.risk ===
            "ONLY_MANUAL_REVIEW",
        ).length,
      noAutomaticFallbackCount:
        scopes.filter(
          (scope) =>
            scope.risk ===
            "NO_AUTOMATIC_FALLBACK",
        ).length,
      multipleAutomaticRatesCount:
        scopes.filter(
          (scope) =>
            scope.risk ===
            "MULTIPLE_AUTOMATIC_RATES",
        ).length,
    },
    blockingScopes,
    scopes,
  };
}


function recommendedActionFor(
  scope: IndiaGstCoverageAuditRecord,
): string {
  switch (scope.risk) {
    case "ONLY_MANUAL_REVIEW":
      return "Add or approve at least one legally valid automatic fallback candidate for this classification scope.";

    case "NO_AUTOMATIC_FALLBACK":
      return "Add an unconditional residual candidate or encode sufficient structured conditions for automatic determination.";

    case "MULTIPLE_AUTOMATIC_RATES":
      return "Resolve the competing automatic candidates through classification specificity, effective dates, exclusions or structured facts.";

    case "CLEAR":
    default:
      return "No activation correction is required for this classification scope.";
  }
}

function reportScope(
  scope: IndiaGstCoverageAuditRecord,
): IndiaGstActivationPreflightReportScope {
  return {
    classificationSystem:
      scope.classificationSystem,
    classificationCode:
      scope.classificationCode,
    decision:
      scope.risk === "CLEAR"
        ? "PASS"
        : "BLOCK",
    risk: scope.risk,
    recordCount:
      scope.recordCount,
    automaticCandidateCount:
      scope.automaticCandidateCount,
    manualReviewCandidateCount:
      scope.manualReviewCandidateCount,
    taxableCandidateCount:
      scope.taxableCandidateCount,
    exemptCandidateCount:
      scope.exemptCandidateCount,
    rates: scope.rates,
    sourceRecordIds:
      scope.sourceRecordIds,
    reasons: scope.reasons,
    recommendedAction:
      recommendedActionFor(scope),
  };
}

export function buildIndiaGstActivationPreflightReport(
  preflight: IndiaGstActivationPreflight,
): IndiaGstActivationPreflightReport {
  const blockingScopes =
    preflight.blockingScopes.map(
      reportScope,
    );

  const reviewedClearScopes =
    preflight.scopes
      .filter(
        (scope) =>
          scope.risk === "CLEAR",
      )
      .map(reportScope);

  return {
    activationId:
      preflight.activationId,
    effectiveOn:
      preflight.effectiveOn,
    generatedAt:
      preflight.generatedAt,
    decision:
      preflight.passed
        ? "SAFE_TO_ACTIVATE"
        : "BLOCK_ACTIVATION",
    passed:
      preflight.passed,
    headline:
      preflight.passed
        ? `Activation is safe to proceed across ${preflight.summary.classificationScopeCount} reviewed classification scopes.`
        : `Activation is blocked by ${blockingScopes.length} incomplete or conflicting classification scopes.`,
    summary:
      preflight.summary,
    blockingScopeCount:
      blockingScopes.length,
    blockingScopes,
    reviewedClearScopes,
    nextActions:
      preflight.passed
        ? [
            "Proceed with controlled activation using the existing confirmation header.",
            "Retain the preflight report with the activation audit trail.",
          ]
        : [
            "Correct every blocking classification scope before importing the activation.",
            "Rerun the preflight report after the statutory dataset is amended.",
            "Do not bypass the activation completeness gate.",
          ],
  };
}
