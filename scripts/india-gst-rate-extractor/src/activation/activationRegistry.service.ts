import {
  createHash,
} from "node:crypto";
import type {
  IndiaGstActivationInput,
  IndiaGstActivationIssue,
  IndiaGstActivationManifest,
  IndiaGstActivationRegistry,
  IndiaGstActivationResult,
  IndiaGstRollbackInput,
  IndiaGstRollbackResult,
} from "../contracts/indiaGstActivation.types.js";
import {
  candidateChecksum,
  recordsChecksum,
} from "./activationChecksum.service.js";

export function createEmptyActivationRegistry(
  createdAt =
    new Date().toISOString(),
): IndiaGstActivationRegistry {
  return {
    schemaVersion: "1.0.0",
    jurisdiction: "INDIA",
    taxRegime: "GST",
    activationCount: 0,
    createdAt,
    updatedAt: createdAt,
    activations: [],
  };
}

function activationId(
  candidateId: string,
  candidateHash: string,
): string {
  return `gstactivation_${createHash(
    "sha256",
  )
    .update(
      `${candidateId}|${candidateHash}`,
      "utf8",
    )
    .digest("hex")
    .slice(0, 32)}`;
}

function errors(
  issues: IndiaGstActivationIssue[],
): number {
  return issues.filter(
    (issue) =>
      issue.severity === "ERROR",
  ).length;
}

function warnings(
  issues: IndiaGstActivationIssue[],
): number {
  return issues.filter(
    (issue) =>
      issue.severity ===
      "WARNING",
  ).length;
}

export function activateCandidate(
  registry: IndiaGstActivationRegistry,
  input: IndiaGstActivationInput,
): IndiaGstActivationResult {
  const issues:
    IndiaGstActivationIssue[] = [];
  const candidate = input.candidate;
  const activatedAt =
    input.activatedAt ??
    new Date().toISOString();

  if (
    candidate.candidateStatus !==
      "ELIGIBLE_FOR_MANUAL_ACTIVATION" ||
    candidate.activationBlocked
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_CANDIDATE_NOT_ELIGIBLE",
      message:
        "Only an unblocked candidate eligible for manual activation can be activated.",
      activationCandidateId:
        candidate.activationCandidateId,
    });
  }

  if (
    candidate.includedRecordCount !==
      candidate.records.length
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_CANDIDATE_RECORD_COUNT_MISMATCH",
      message:
        "Candidate included record count does not match its record collection.",
      activationCandidateId:
        candidate.activationCandidateId,
    });
  }

  if (
    !input.operator.operatorId.trim()
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_OPERATOR_REQUIRED",
      message:
        "Activation operator ID is required.",
      activationCandidateId:
        candidate.activationCandidateId,
    });
  }

  if (
    !input.operator.reason.trim()
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_REASON_REQUIRED",
      message:
        "Activation reason is required.",
      activationCandidateId:
        candidate.activationCandidateId,
    });
  }

  const candidateHash =
    candidateChecksum(candidate);
  const nextActivationId =
    activationId(
      candidate.activationCandidateId,
      candidateHash,
    );
  const duplicate =
    registry.activations.find(
      (item) =>
        item.activationId ===
          nextActivationId ||
        item.sourceActivationCandidateId ===
          candidate
            .activationCandidateId,
    );

  if (duplicate) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_CANDIDATE_ALREADY_ACTIVATED",
      message:
        "This activation candidate has already been activated.",
      activationId:
        duplicate.activationId,
      activationCandidateId:
        candidate.activationCandidateId,
    });
  }

  if (errors(issues) > 0) {
    return {
      valid: false,
      activated: false,
      ...(registry.activeActivationId
        ? {
            activeActivationId:
              registry.activeActivationId,
          }
        : {}),
      recordCount: 0,
      errorCount: errors(issues),
      warningCount:
        warnings(issues),
      issues,
      registry,
    };
  }

  const priorActive =
    registry.activations.find(
      (item) =>
        item.activationId ===
          registry.activeActivationId &&
        item.activationStatus ===
          "ACTIVE",
    );

  const manifest:
    IndiaGstActivationManifest = {
      activationId:
        nextActivationId,
      activationStatus: "ACTIVE",
      activatedAt,
      activatedBy:
        input.operator,
      sourceActivationCandidateId:
        candidate
          .activationCandidateId,
      sourceReviewQueueId:
        candidate.sourceReviewQueueId,
      sourceStagingDatasetId:
        candidate
          .sourceStagingDatasetId,
      sourceDatasetId:
        candidate.sourceDatasetId,
      sourceVersion:
        candidate.sourceVersion,
      lawVersion:
        candidate.lawVersion,
      effectiveFrom:
        candidate.effectiveFrom,
      recordCount:
        candidate.records.length,
      automaticallyReadyCount:
        candidate
          .automaticallyReadyCount,
      manuallyApprovedCount:
        candidate
          .manuallyApprovedCount,
      recordsChecksumSha256:
        recordsChecksum(
          candidate.records,
        ),
      candidateChecksumSha256:
        candidateHash,
      ...(priorActive
        ? {
            supersedesActivationId:
              priorActive.activationId,
          }
        : {}),
      records:
        candidate.records,
    };

  const activations =
    registry.activations.map(
      (item) =>
        priorActive &&
        item.activationId ===
          priorActive.activationId
          ? {
              ...item,
              activationStatus:
                "SUPERSEDED" as const,
              supersededByActivationId:
                manifest.activationId,
              supersededAt:
                activatedAt,
            }
          : item,
    );

  activations.push(manifest);

  const nextRegistry:
    IndiaGstActivationRegistry = {
      ...registry,
      activeActivationId:
        manifest.activationId,
      activationCount:
        activations.length,
      updatedAt: activatedAt,
      activations,
    };

  return {
    valid: true,
    activated: true,
    activationId:
      manifest.activationId,
    ...(priorActive
      ? {
          supersededActivationId:
            priorActive.activationId,
        }
      : {}),
    activeActivationId:
      manifest.activationId,
    recordCount:
      manifest.recordCount,
    errorCount: 0,
    warningCount:
      warnings(issues),
    issues,
    registry: nextRegistry,
    manifest,
  };
}

export function rollbackActivation(
  registry: IndiaGstActivationRegistry,
  input: IndiaGstRollbackInput,
): IndiaGstRollbackResult {
  const issues:
    IndiaGstActivationIssue[] = [];
  const rolledBackAt =
    input.rolledBackAt ??
    new Date().toISOString();
  const target =
    registry.activations.find(
      (item) =>
        item.activationId ===
        input.activationId,
    );

  if (!target) {
    issues.push({
      severity: "ERROR",
      code:
        "ROLLBACK_ACTIVATION_NOT_FOUND",
      message:
        "The requested activation does not exist.",
      activationId:
        input.activationId,
    });
  } else if (
    target.activationStatus !==
      "ACTIVE" ||
    registry.activeActivationId !==
      target.activationId
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ROLLBACK_TARGET_NOT_ACTIVE",
      message:
        "Only the currently active activation can be rolled back.",
      activationId:
        input.activationId,
    });
  }

  if (
    !input.operator.operatorId.trim()
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ROLLBACK_OPERATOR_REQUIRED",
      message:
        "Rollback operator ID is required.",
      activationId:
        input.activationId,
    });
  }

  if (
    !input.operator.reason.trim()
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ROLLBACK_REASON_REQUIRED",
      message:
        "Rollback reason is required.",
      activationId:
        input.activationId,
    });
  }

  if (
    errors(issues) > 0 ||
    !target
  ) {
    return {
      valid: false,
      rolledBack: false,
      ...(registry.activeActivationId
        ? {
            activeActivationId:
              registry.activeActivationId,
          }
        : {}),
      errorCount: errors(issues),
      warningCount:
        warnings(issues),
      issues,
      registry,
    };
  }

  const prior =
    target.supersedesActivationId
      ? registry.activations.find(
          (item) =>
            item.activationId ===
            target
              .supersedesActivationId,
        )
      : undefined;

  const activations =
    registry.activations.map(
      (item) => {
        if (
          item.activationId ===
          target.activationId
        ) {
          return {
            ...item,
            activationStatus:
              "ROLLED_BACK" as const,
            rolledBackAt,
            rolledBackBy:
              input.operator,
            rollbackReason:
              input.operator.reason,
          };
        }

        if (
          prior &&
          item.activationId ===
            prior.activationId
        ) {
          const restored = {
            ...item,
            activationStatus:
              "ACTIVE" as const,
          };

          delete restored
            .supersededByActivationId;
          delete restored.supersededAt;

          return restored;
        }

        return item;
      },
    );

  const nextRegistry:
    IndiaGstActivationRegistry = {
      ...registry,
      ...(prior
        ? {
            activeActivationId:
              prior.activationId,
          }
        : {}),
      updatedAt: rolledBackAt,
      activations,
    };

  if (!prior) {
    delete nextRegistry
      .activeActivationId;
  }

  return {
    valid: true,
    rolledBack: true,
    rolledBackActivationId:
      target.activationId,
    ...(prior
      ? {
          restoredActivationId:
            prior.activationId,
          activeActivationId:
            prior.activationId,
        }
      : {}),
    errorCount: 0,
    warningCount:
      warnings(issues),
    issues,
    registry: nextRegistry,
  };
}
