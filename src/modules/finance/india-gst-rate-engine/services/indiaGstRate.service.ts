import type {
  IndiaGstActivationManifest,
  IndiaGstRateSearchQuery,
  IndiaGstRollbackRequest,
  IndiaGstRateDeterminationInput,
  IndiaGstRateDeterminationResult,
  IndiaGstRateCandidate,
  IndiaGstProvisionalRate,
  IndiaGstActivationCompletenessAudit,
  IndiaGstActivationPreflight,
  IndiaGstActivationPreflightReport,
} from "../types/indiaGstRate.types";
import { IndiaGstRateRepository } from "../repositories/indiaGstRate.repository";
import {
  auditIndiaGstActivationManifest,
  buildIndiaGstActivationPreflightReport,
} from "../business-rules/indiaGstActivationCompletenessGate.rules";
import { rankIndiaGstCandidates } from "../business-rules/indiaGstRateDetermination.rules";
import {
  orderIndiaGstResolvedCandidates,
  resolveIndiaGstCandidates,
} from "../business-rules/indiaGstRateFactResolution.rules";

const IMPORT_CHUNK_SIZE = 100;


function provisionalConfidence(
  candidate: IndiaGstRateCandidate,
  tiedCandidateCount: number,
): IndiaGstProvisionalRate["confidence"] {
  if (tiedCandidateCount > 1) {
    return "LOW";
  }

  if (
    candidate.unresolvedConditions ||
    candidate.classificationCode === "*"
  ) {
    return "MEDIUM";
  }

  return "HIGH";
}

function buildProvisionalRate(
  candidate: IndiaGstRateCandidate,
  tiedCandidateCount: number,
): IndiaGstProvisionalRate {
  return {
    candidateRecordSequence:
      candidate.recordSequence,
    sourceRecordId:
      candidate.sourceRecordId,
    classificationCode:
      candidate.classificationCode,
    matchScope:
      candidate.matchScope,
    totalGstRate:
      candidate.totalGstRate,
    cgstRate:
      candidate.cgstRate,
    sgstRate:
      candidate.sgstRate,
    igstRate:
      candidate.igstRate,
    utgstRate:
      candidate.utgstRate,
    cessRate:
      candidate.cessRate,
    cessAmount:
      candidate.cessAmount,
    taxability:
      candidate.taxability,
    reverseChargeApplicable:
      candidate.reverseChargeApplicable,
    scheduleCode:
      candidate.scheduleCode,
    scheduleName:
      candidate.scheduleName,
    notificationNumber:
      candidate.notificationNumber,
    notificationDate:
      candidate.notificationDate,
    notificationSerialNumber:
      candidate.notificationSerialNumber,
    notificationEntryDescription:
      candidate.notificationEntryDescription,
    effectiveFrom:
      candidate.effectiveFrom,
    effectiveTo:
      candidate.effectiveTo,
    confidence:
      provisionalConfidence(
        candidate,
        tiedCandidateCount,
      ),
    provisional: true,
    unresolvedConditionReasons:
      candidate
        .unresolvedConditionReasons,
  };
}

export class IndiaGstRateService {
  constructor(private readonly repository: IndiaGstRateRepository) {}

  preflightActivation(
    manifest: IndiaGstActivationManifest,
  ): IndiaGstActivationPreflight {
    return auditIndiaGstActivationManifest(
      manifest,
    );
  }


  preflightActivationReport(
    manifest: IndiaGstActivationManifest,
  ): IndiaGstActivationPreflightReport {
    return buildIndiaGstActivationPreflightReport(
      this.preflightActivation(
        manifest,
      ),
    );
  }

  async importActivation(manifest: IndiaGstActivationManifest) {
    const duplicate = await this.repository.findByCandidateId(manifest.sourceActivationCandidateId);
    if (duplicate) {
      throw new Error(`Activation candidate has already been imported as ${duplicate.activationId}.`);
    }

    const priorActivationId = await this.repository.beginImport(manifest);

    try {
      for (let start = 0; start < manifest.records.length; start += IMPORT_CHUNK_SIZE) {
        await this.repository.insertRecordChunk(
          manifest,
          start,
          Math.min(start + IMPORT_CHUNK_SIZE, manifest.records.length),
        );
      }

      const persistedRecordCount = await this.repository.countRecords(manifest.activationId);
      if (persistedRecordCount !== manifest.recordCount) {
        throw new Error(`GST activation persistence verification failed: expected ${manifest.recordCount}, found ${persistedRecordCount}.`);
      }

      await this.repository.finalizeImport(manifest, priorActivationId);

      return {
        activationId: manifest.activationId,
        activeActivationId: manifest.activationId,
        supersededActivationId: priorActivationId,
        recordCount: persistedRecordCount,
        status: "ACTIVE" as const,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "GST activation import failed.";
      await this.repository.markImportFailed(manifest.activationId, message);
      throw error;
    }
  }


  async determineRate(
    input: IndiaGstRateDeterminationInput,
  ): Promise<IndiaGstRateDeterminationResult> {
    const active = await this.repository.findActive();
    if (!active) {
      return {
        status: "NOT_FOUND",
        activationId: null,
        effectiveOn: input.effectiveOn,
        classificationSystem: input.classificationSystem,
        classificationCode: input.classificationCode,
        description: input.description ?? null,
        selected: null,
        provisionalRate: null,
        candidates: [],
        taxBreakup: { totalGstRate: null, cgstRate: null, sgstRate: null, igstRate: null, utgstRate: null, cessRate: null, cessAmount: null },
        warnings: ["No active India GST rate version exists."],
        missingFacts: [],
        explanation: "No active statutory GST dataset is available.",
      };
    }

    const records = await this.repository.findDeterminationCandidates(
      input.classificationSystem,
      input.classificationCode,
      input.effectiveOn,
      input.includeWildcardCandidates !== false,
    );
    const rankedCandidates = rankIndiaGstCandidates(input, records);
    const candidates =
      orderIndiaGstResolvedCandidates(
        resolveIndiaGstCandidates(
          input,
          rankedCandidates,
        ),
      );
    if (candidates.length === 0) {
      return {
        status: "NOT_FOUND",
        activationId: active.activationId,
        effectiveOn: input.effectiveOn,
        classificationSystem: input.classificationSystem,
        classificationCode: input.classificationCode,
        description: input.description ?? null,
        selected: null,
        provisionalRate: null,
        candidates: [],
        taxBreakup: { totalGstRate: null, cgstRate: null, sgstRate: null, igstRate: null, utgstRate: null, cessRate: null, cessAmount: null },
        warnings: [],
        missingFacts: [],
        explanation: "No effective statutory rate candidate matched the classification.",
      };
    }

    const applicableCandidates = candidates.filter(
      (item) => item.factResolution?.applicability !== "DOES_NOT_APPLY",
    );
    const top = applicableCandidates[0];
    if (!top) {
      return {
        status: "NOT_FOUND",
        activationId: active.activationId,
        effectiveOn: input.effectiveOn,
        classificationSystem: input.classificationSystem,
        classificationCode: input.classificationCode,
        description: input.description ?? null,
        selected: null,
        provisionalRate: null,
        candidates: candidates.slice(0, 25),
        taxBreakup: { totalGstRate: null, cgstRate: null, sgstRate: null, igstRate: null, utgstRate: null, cessRate: null, cessAmount: null },
        warnings: ["All matched statutory candidates were excluded by the supplied facts."],
        missingFacts: [],
        explanation: "No statutory candidate remains applicable after fact resolution.",
      };
    }

    const tied = applicableCandidates.filter(
      (item) =>
        item.matchRank === top.matchRank &&
        item.factResolution?.applicability !== "UNRESOLVED",
    );
    const unresolved =
      top.factResolution?.applicability === "UNRESOLVED" ||
      top.unresolvedConditions;
    const status = unresolved
      ? "UNRESOLVED_CONDITIONS"
      : tied.length > 1
        ? "MULTIPLE_CANDIDATES"
        : "DETERMINED";
    const selected =
      status === "DETERMINED"
        ? top
        : null;
    const provisionalRate =
      status === "DETERMINED"
        ? null
        : buildProvisionalRate(
            top,
            tied.length,
          );
    const missingFacts =
      top.factResolution?.missingFacts ?? [];
    const warnings = [
      ...(unresolved ? top.unresolvedConditionReasons : []),
      ...(tied.length > 1 ? [`${tied.length} candidates have the same highest legal-match rank.`] : []),
    ];

    return {
      status,
      activationId: active.activationId,
      effectiveOn: input.effectiveOn,
      classificationSystem: input.classificationSystem,
      classificationCode: input.classificationCode,
      description: input.description ?? null,
      selected,
      provisionalRate,
      candidates:
        candidates.slice(0, 25),
      taxBreakup: {
        totalGstRate: selected?.totalGstRate ?? null,
        cgstRate: selected?.cgstRate ?? null,
        sgstRate: selected?.sgstRate ?? null,
        igstRate: selected?.igstRate ?? null,
        utgstRate: selected?.utgstRate ?? null,
        cessRate: selected?.cessRate ?? null,
        cessAmount: selected?.cessAmount ?? null,
      },
      warnings,
      missingFacts,
      explanation: status === "DETERMINED"
        ? `${top.totalGstRate}% GST determined from ${top.notificationNumber}, serial ${top.notificationSerialNumber ?? "not specified"}.`
        : status === "MULTIPLE_CANDIDATES"
          ? `Multiple equally ranked statutory candidates require selection or additional facts. The provisional rate shown is from the first ranked candidate and is not final.`
          : `The best statutory candidate indicates ${top.totalGstRate}% GST, but unresolved legal or description conditions prevent final determination.`,
    };
  }


  async auditActiveCompleteness(
    effectiveOn: string,
  ): Promise<
    IndiaGstActivationCompletenessAudit
  > {
    const result =
      await this.repository
        .auditActiveCoverage(
          effectiveOn,
        );

    if (!result.activationId) {
      throw new Error(
        "No active India GST rate version exists.",
      );
    }

    const riskScopes =
      result.scopes.filter(
        (scope) =>
          scope.risk !== "CLEAR",
      );

    return {
      activationId:
        result.activationId,
      effectiveOn,
      generatedAt:
        new Date().toISOString(),
      summary: {
        classificationScopeCount:
          result.scopes.length,
        clearScopeCount:
          result.scopes.length -
          riskScopes.length,
        riskScopeCount:
          riskScopes.length,
        onlyManualReviewCount:
          result.scopes.filter(
            (scope) =>
              scope.risk ===
              "ONLY_MANUAL_REVIEW",
          ).length,
        noAutomaticFallbackCount:
          result.scopes.filter(
            (scope) =>
              scope.risk ===
              "NO_AUTOMATIC_FALLBACK",
          ).length,
        multipleAutomaticRatesCount:
          result.scopes.filter(
            (scope) =>
              scope.risk ===
              "MULTIPLE_AUTOMATIC_RATES",
          ).length,
      },
      scopes:
        result.scopes,
    };
  }

  getActive() { return this.repository.findActive(); }
  listActivations(limit: number, offset: number) { return this.repository.listActivations(limit, offset); }
  getActivation(id: string) { return this.repository.findActivationById(id); }
  searchRates(query: IndiaGstRateSearchQuery) { return this.repository.searchRates(query); }

  async rollback(id: string, input: IndiaGstRollbackRequest) {
    const restoredActivationId = await this.repository.rollbackActivation(id, input);
    return { rolledBackActivationId: id, restoredActivationId, activeActivationId: restoredActivationId };
  }
}
