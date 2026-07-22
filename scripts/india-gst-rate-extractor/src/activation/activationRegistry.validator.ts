import type {
  IndiaGstActivationIssue,
  IndiaGstActivationRegistry,
} from "../contracts/indiaGstActivation.types.js";
import {
  candidateChecksum,
  recordsChecksum,
} from "./activationChecksum.service.js";

export function validateActivationRegistry(
  registry:
    IndiaGstActivationRegistry,
): IndiaGstActivationIssue[] {
  const issues:
    IndiaGstActivationIssue[] = [];
  const ids =
    new Set<string>();
  let activeCount = 0;

  if (
    registry.activationCount !==
    registry.activations.length
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVATION_REGISTRY_COUNT_MISMATCH",
      message:
        "Registry activation count does not match the activation collection.",
    });
  }

  for (
    const manifest of
    registry.activations
  ) {
    if (
      ids.has(
        manifest.activationId,
      )
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "DUPLICATE_ACTIVATION_ID",
        message:
          "Registry contains a duplicate activation ID.",
        activationId:
          manifest.activationId,
      });
    }

    ids.add(manifest.activationId);

    if (
      manifest.activationStatus ===
      "ACTIVE"
    ) {
      activeCount += 1;
    }

    if (
      manifest.recordCount !==
      manifest.records.length
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "ACTIVATION_RECORD_COUNT_MISMATCH",
        message:
          "Activation record count does not match its records.",
        activationId:
          manifest.activationId,
      });
    }

    if (
      recordsChecksum(
        manifest.records,
      ) !==
      manifest.recordsChecksumSha256
    ) {
      issues.push({
        severity: "ERROR",
        code:
          "ACTIVATION_RECORD_CHECKSUM_MISMATCH",
        message:
          "Activation records no longer match the immutable checksum.",
        activationId:
          manifest.activationId,
      });
    }
  }

  if (
    activeCount > 1
  ) {
    issues.push({
      severity: "ERROR",
      code:
        "MULTIPLE_ACTIVE_ACTIVATIONS",
      message:
        "Only one GST activation may be active.",
    });
  }

  if (
    registry.activeActivationId
  ) {
    const active =
      registry.activations.find(
        (item) =>
          item.activationId ===
            registry
              .activeActivationId &&
          item.activationStatus ===
            "ACTIVE",
      );

    if (!active) {
      issues.push({
        severity: "ERROR",
        code:
          "ACTIVE_ACTIVATION_POINTER_INVALID",
        message:
          "Registry active activation pointer is invalid.",
        activationId:
          registry.activeActivationId,
      });
    }
  } else if (activeCount > 0) {
    issues.push({
      severity: "ERROR",
      code:
        "ACTIVE_ACTIVATION_POINTER_MISSING",
      message:
        "Registry has an active activation but no active pointer.",
    });
  }

  return issues;
}
