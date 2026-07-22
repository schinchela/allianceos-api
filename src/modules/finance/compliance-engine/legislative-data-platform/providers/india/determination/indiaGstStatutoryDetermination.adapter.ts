import type {
  ClassificationCatalogueService,
} from "../../../classification";

import type {
  ClassificationRateService,
  LegislativeClassificationRate,
} from "../../../rates";

import {
  normalizeRateClassificationCode,
} from "../../../rates";

import {
  evaluateIndiaGstConditions,
} from "./indiaGstConditionEvaluator";

import type {
  IndiaGstDeterminationIssue,
  IndiaGstRateCandidate,
  IndiaGstSelectedTaxTreatment,
  IndiaGstStatutoryDeterminationRequest,
  IndiaGstStatutoryDeterminationResult,
} from "./indiaGstStatutoryDetermination.types";

function isIsoDate(
  value: string,
): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(
    value,
  );
}

function isConditionalRate(
  rate: LegislativeClassificationRate,
): boolean {
  return Boolean(
    rate.conditionExpression ||
      rate.requiredConditions ||
      rate.excludedConditions,
  );
}

function makeTreatment(
  candidate: IndiaGstRateCandidate,
): IndiaGstSelectedTaxTreatment {
  const rate = candidate.rate;

  return {
    rateId: rate.id,
    classificationRateCode:
      rate.classificationCode,
    matchType: candidate.matchType,
    rateEntryType: rate.rateEntryType,
    taxability: rate.taxability,
    totalGstRate: rate.totalGstRate,
    cgstRate: rate.cgstRate,
    sgstRate: rate.sgstRate,
    igstRate: rate.igstRate,
    utgstRate: rate.utgstRate,
    cessRate: rate.cessRate,
    cessAmount: rate.cessAmount,
    cessUnitCode: rate.cessUnitCode,
    cessCalculationBasis:
      rate.cessCalculationBasis,
    reverseChargeApplicable:
      rate.reverseChargeApplicable,
    reverseChargeCategory:
      rate.reverseChargeCategory,
    inputTaxCreditAllowed:
      rate.inputTaxCreditAllowed,
    notificationNumber:
      rate.notificationNumber,
    notificationDate:
      rate.notificationDate,
    notificationSerialNumber:
      rate.notificationSerialNumber,
    notificationEntryDescription:
      rate.notificationEntryDescription,
    effectiveFrom: rate.effectiveFrom,
    effectiveTo: rate.effectiveTo,
    sourceAuthority:
      rate.sourceAuthority,
    sourceDocumentReference:
      rate.sourceDocumentReference,
  };
}

function candidatePriority(
  candidate: IndiaGstRateCandidate,
): number {
  let priority = 0;

  if (candidate.matchType === "EXACT") {
    priority += 1000;
  }

  priority +=
    candidate.rate
      .normalizedClassificationCode
      .length * 10;

  if (!candidate.conditional) {
    priority += 5;
  }

  if (
    candidate.conditionMatched === true
  ) {
    priority += 3;
  }

  return priority;
}

export class IndiaGstStatutoryDeterminationAdapter {
  constructor(
    private readonly classifications:
      ClassificationCatalogueService,
    private readonly rates:
      ClassificationRateService,
  ) {}

  async determine(
    request: IndiaGstStatutoryDeterminationRequest,
  ): Promise<IndiaGstStatutoryDeterminationResult> {
    const issues:
      IndiaGstDeterminationIssue[] = [];

    const normalizedCode =
      normalizeRateClassificationCode(
        request.classificationCode,
      );

    if (!normalizedCode) {
      return {
        success: false,
        classification: null,
        selectedTreatment: null,
        candidates: [],
        issues: [
          {
            severity: "ERROR",
            code: "CLASSIFICATION_CODE_REQUIRED",
            message:
              "A classification code is required for statutory determination.",
          },
        ],
        ambiguous: false,
        requiresManualReview: true,
        snapshot: null,
      };
    }

    if (!isIsoDate(request.transactionDate)) {
      return {
        success: false,
        classification: null,
        selectedTreatment: null,
        candidates: [],
        issues: [
          {
            severity: "ERROR",
            code: "TRANSACTION_DATE_INVALID",
            message:
              "transactionDate must use YYYY-MM-DD format.",
          },
        ],
        ambiguous: false,
        requiresManualReview: true,
        snapshot: null,
      };
    }

    const classification =
      await this.classifications
        .resolveEffectiveCode({
          providerCode: "INDIA_GST",
          countryCode: "IN",
          lawCode: "INDIA_GST",
          lawVersion:
            request.lawVersion,
          classificationSystem:
            request.classificationSystem,
          code: normalizedCode,
          transactionDate:
            request.transactionDate,
        });

    if (!classification) {
      return {
        success: false,
        classification: null,
        selectedTreatment: null,
        candidates: [],
        issues: [
          {
            severity: "ERROR",
            code: "CLASSIFICATION_NOT_FOUND",
            message:
              "No active effective classification was found for the requested code and transaction date.",
          },
        ],
        ambiguous: false,
        requiresManualReview: true,
        snapshot: null,
      };
    }

    const resolution =
      await this.rates.resolve({
        providerCode: "INDIA_GST",
        countryCode: "IN",
        lawCode: "INDIA_GST",
        lawVersion:
          request.lawVersion,
        classificationSystem:
          request.classificationSystem,
        classificationCode:
          normalizedCode,
        transactionDate:
          request.transactionDate,
        includeConditional: true,
      });

    if (!resolution.matched) {
      return {
        success: false,
        classification,
        selectedTreatment: null,
        candidates: [],
        issues: [
          {
            severity: "ERROR",
            code: "RATE_NOT_FOUND",
            message:
              "No active effective GST rate was found for the resolved classification.",
            classificationId:
              classification.id,
          },
        ],
        ambiguous: false,
        requiresManualReview: true,
        snapshot: null,
      };
    }

    const allCandidates:
      IndiaGstRateCandidate[] =
      resolution.allMatches.map(
        (rate) => {
          const condition =
            evaluateIndiaGstConditions({
              conditionExpression:
                rate.conditionExpression,
              requiredConditions:
                rate.requiredConditions,
              excludedConditions:
                rate.excludedConditions,
              context:
                request.conditionContext,
            });

          const rejectionReasons =
            [...condition.reasons];

          if (
            request.reverseChargeContext ===
              "FORWARD_CHARGE" &&
            rate.reverseChargeApplicable
          ) {
            rejectionReasons.push(
              "Rate applies under reverse charge but the request specifies forward charge.",
            );
          }

          if (
            request.reverseChargeContext ===
              "REVERSE_CHARGE" &&
            !rate.reverseChargeApplicable
          ) {
            rejectionReasons.push(
              "Rate is a forward-charge treatment but the request specifies reverse charge.",
            );
          }

          return {
            rate,
            matchType:
              rate.normalizedClassificationCode ===
              normalizedCode
                ? "EXACT"
                : "INHERITED",
            conditional:
              isConditionalRate(rate),
            conditionMatched:
              condition.matched,
            selected: false,
            rejectionReasons,
          };
        },
      );

    const eligibleCandidates =
      allCandidates
        .filter(
          (candidate) =>
            candidate.rejectionReasons
              .length === 0,
        )
        .filter(
          (candidate) =>
            request.includeConditionalRates ===
              true ||
            !candidate.conditional ||
            candidate.conditionMatched ===
              true,
        )
        .sort(
          (left, right) =>
            candidatePriority(right) -
            candidatePriority(left),
        );

    if (
      allCandidates.some(
        (candidate) =>
          candidate.conditional &&
          candidate.conditionMatched === null,
      )
    ) {
      issues.push({
        severity: "WARNING",
        code: "CONDITION_CONTEXT_INCOMPLETE",
        message:
          "One or more conditional GST rates could not be evaluated because condition context was not supplied.",
      });
    }

    if (
      allCandidates.some(
        (candidate) =>
          candidate.rate
            .reverseChargeApplicable,
      ) &&
      !request.reverseChargeContext
    ) {
      issues.push({
        severity: "WARNING",
        code: "REVERSE_CHARGE_CONTEXT_MISSING",
        message:
          "Reverse-charge rate candidates exist but reverseChargeContext was not supplied.",
      });
    }

    const selected =
      eligibleCandidates[0] ?? null;

    if (!selected) {
      return {
        success: false,
        classification,
        selectedTreatment: null,
        candidates: allCandidates,
        issues: [
          ...issues,
          {
            severity: "ERROR",
            code: "NO_ELIGIBLE_RATE",
            message:
              "Rate candidates were found, but none satisfied the supplied statutory context.",
          },
        ],
        ambiguous: false,
        requiresManualReview: true,
        snapshot: null,
      };
    }

    selected.selected = true;

    const selectedPriority =
      candidatePriority(selected);

    const equallyPreferred =
      eligibleCandidates.filter(
        (candidate) =>
          candidatePriority(candidate) ===
          selectedPriority,
      );

    const distinctTreatments =
      new Set(
        equallyPreferred.map(
          (candidate) =>
            [
              candidate.rate.taxability,
              candidate.rate.totalGstRate,
              candidate.rate.cgstRate,
              candidate.rate.sgstRate,
              candidate.rate.igstRate,
              candidate.rate.utgstRate,
              candidate.rate.cessRate ??
                "",
              candidate.rate.cessAmount ??
                "",
              candidate.rate
                .reverseChargeApplicable,
            ].join("|"),
        ),
      );

    const ambiguous =
      distinctTreatments.size > 1;

    if (ambiguous) {
      issues.push({
        severity: "WARNING",
        code: "RATE_DETERMINATION_AMBIGUOUS",
        message:
          "Multiple equally preferred statutory rate treatments were found.",
      });
    }

    if (
      selected.matchType === "INHERITED"
    ) {
      issues.push({
        severity: "INFO",
        code: "INHERITED_RATE_SELECTED",
        message:
          "The selected GST rate was inherited from a parent classification.",
        rateId: selected.rate.id,
        classificationId:
          classification.id,
      });
    }

    const selectedTreatment =
      makeTreatment(selected);

    const snapshot = {
      providerCode:
        "INDIA_GST" as const,
      countryCode: "IN" as const,
      lawCode:
        "INDIA_GST" as const,
      lawVersion:
        selected.rate.lawVersion,
      transactionDate:
        request.transactionDate,
      classificationSystem:
        request.classificationSystem,
      requestedClassificationCode:
        normalizedCode,
      resolvedClassificationId:
        classification.id,
      resolvedClassificationCode:
        classification.normalizedCode,
      resolvedClassificationDescription:
        classification.description,
      resolvedClassificationEffectiveFrom:
        classification.effectiveFrom,
      resolvedClassificationEffectiveTo:
        classification.effectiveTo,
      selectedRateId:
        selected.rate.id,
      selectedRateEffectiveFrom:
        selected.rate.effectiveFrom,
      selectedRateEffectiveTo:
        selected.rate.effectiveTo,
      taxability:
        selected.rate.taxability,
      rateEntryType:
        selected.rate.rateEntryType,
      totalGstRate:
        selected.rate.totalGstRate,
      cgstRate:
        selected.rate.cgstRate,
      sgstRate:
        selected.rate.sgstRate,
      igstRate:
        selected.rate.igstRate,
      utgstRate:
        selected.rate.utgstRate,
      cessRate:
        selected.rate.cessRate,
      cessAmount:
        selected.rate.cessAmount,
      cessUnitCode:
        selected.rate.cessUnitCode,
      cessCalculationBasis:
        selected.rate
          .cessCalculationBasis,
      reverseChargeApplicable:
        selected.rate
          .reverseChargeApplicable,
      reverseChargeCategory:
        selected.rate
          .reverseChargeCategory,
      inputTaxCreditAllowed:
        selected.rate
          .inputTaxCreditAllowed,
      notificationNumber:
        selected.rate
          .notificationNumber,
      notificationDate:
        selected.rate
          .notificationDate,
      notificationSerialNumber:
        selected.rate
          .notificationSerialNumber,
      determinedAt:
        new Date().toISOString(),
      determinationVersion:
        "1.0" as const,
    };

    return {
      success: !ambiguous,
      classification,
      selectedTreatment,
      candidates: allCandidates,
      issues,
      ambiguous,
      requiresManualReview:
        ambiguous ||
        issues.some(
          (issue) =>
            issue.severity === "ERROR",
        ),
      snapshot,
    };
  }
}
