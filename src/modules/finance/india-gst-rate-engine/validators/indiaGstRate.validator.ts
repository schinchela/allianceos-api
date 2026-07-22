import type {
  IndiaGstActivationManifest,
  IndiaGstRateSearchQuery,
  IndiaGstRollbackRequest,
  IndiaGstRateDeterminationInput,
} from "../types/indiaGstRate.types";

export function validateActivationManifest(
  value: unknown,
): IndiaGstActivationManifest {
  if (!value || typeof value !== "object") {
    throw new Error("Activation manifest body is required.");
  }

  const manifest = value as IndiaGstActivationManifest;

  if (!manifest.activationId?.trim()) {
    throw new Error("activationId is required.");
  }

  if (manifest.activationStatus !== "ACTIVE") {
    throw new Error("Only an ACTIVE toolkit manifest can be imported.");
  }

  if (!Array.isArray(manifest.records)) {
    throw new Error("Manifest records must be an array.");
  }

  if (manifest.recordCount !== manifest.records.length) {
    throw new Error("Manifest recordCount does not match records length.");
  }

  if (!manifest.recordsChecksumSha256?.trim()) {
    throw new Error("recordsChecksumSha256 is required.");
  }

  if (!manifest.candidateChecksumSha256?.trim()) {
    throw new Error("candidateChecksumSha256 is required.");
  }

  if (!manifest.activatedBy?.operatorId?.trim()) {
    throw new Error("activatedBy.operatorId is required.");
  }

  if (!manifest.activatedBy?.reason?.trim()) {
    throw new Error("activatedBy.reason is required.");
  }

  for (const [index, item] of manifest.records.entries()) {
    if (!item.idempotencyKey?.trim()) {
      throw new Error(`Record ${index + 1} is missing idempotencyKey.`);
    }
    if (!item.record?.metadata?.sourceRecordId) {
      throw new Error(`Record ${index + 1} is missing sourceRecordId.`);
    }
    if (!item.record?.classificationCode?.trim()) {
      throw new Error(`Record ${index + 1} is missing classificationCode.`);
    }
    if (!item.record?.notificationNumber?.trim()) {
      throw new Error(`Record ${index + 1} is missing notificationNumber.`);
    }
  }

  return manifest;
}

function boundedInteger(
  value: string | undefined,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  if (!value) return fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < minimum || parsed > maximum) {
    return fallback;
  }
  return parsed;
}

export function parseRateSearchQuery(
  query: Record<string, string>,
): IndiaGstRateSearchQuery {
  return {
    ...(query.classificationSystem ? { classificationSystem: query.classificationSystem.trim().toUpperCase() } : {}),
    ...(query.classificationCode ? { classificationCode: query.classificationCode.trim() } : {}),
    ...(query.notificationNumber ? { notificationNumber: query.notificationNumber.trim() } : {}),
    ...(query.scheduleCode ? { scheduleCode: query.scheduleCode.trim().toUpperCase() } : {}),
    ...(query.taxability ? { taxability: query.taxability.trim().toUpperCase() } : {}),
    ...(query.effectiveOn ? { effectiveOn: query.effectiveOn.trim() } : {}),
    ...(query.search ? { search: query.search.trim() } : {}),
    limit: boundedInteger(query.limit, 50, 1, 250),
    offset: boundedInteger(query.offset, 0, 0, 1_000_000),
  };
}

export function validateRollbackRequest(
  value: unknown,
): IndiaGstRollbackRequest {
  if (!value || typeof value !== "object") {
    throw new Error("Rollback request body is required.");
  }
  const input = value as IndiaGstRollbackRequest;
  if (!input.operatorId?.trim()) throw new Error("operatorId is required.");
  if (!input.reason?.trim()) throw new Error("reason is required.");
  return input;
}


export function validateRateDeterminationInput(
  value: unknown,
): IndiaGstRateDeterminationInput {
  if (!value || typeof value !== "object") {
    throw new Error("Rate determination request body is required.");
  }
  const input = value as Partial<IndiaGstRateDeterminationInput>;
  const classificationSystem = input.classificationSystem?.trim().toUpperCase();
  if (classificationSystem !== "HSN" && classificationSystem !== "SAC") {
    throw new Error("classificationSystem must be HSN or SAC.");
  }
  const classificationCode = input.classificationCode?.replace(/\s+/gu, "").trim();
  if (!classificationCode || !/^\d{2,8}$/u.test(classificationCode)) {
    throw new Error("classificationCode must contain 2 to 8 digits.");
  }
  const effectiveOn = input.effectiveOn?.trim();
  if (!effectiveOn || Number.isNaN(Date.parse(effectiveOn))) {
    throw new Error("effectiveOn must be a valid date.");
  }
  return {
    classificationSystem,
    classificationCode,
    effectiveOn: effectiveOn.slice(0, 10),
    ...(input.description?.trim() ? { description: input.description.trim() } : {}),
    ...(input.supplyType ? { supplyType: input.supplyType } : {}),
    ...(input.reverseCharge !== undefined ? { reverseCharge: input.reverseCharge } : {}),
    includeWildcardCandidates: input.includeWildcardCandidates !== false,
    ...(input.facts ? { facts: validateDeterminationFacts(input.facts) } : {}),
  };
}

function validateDeterminationFacts(
  value: IndiaGstRateDeterminationInput["facts"],
): NonNullable<IndiaGstRateDeterminationInput["facts"]> {
  if (!value || typeof value !== "object") {
    throw new Error("facts must be an object.");
  }

  const candidateResolutions = value.candidateResolutions?.map((item, index) => {
    if (!item?.sourceRecordId?.trim()) {
      throw new Error(`facts.candidateResolutions[${index}].sourceRecordId is required.`);
    }
    if (item.applicability !== "APPLIES" && item.applicability !== "DOES_NOT_APPLY") {
      throw new Error(`facts.candidateResolutions[${index}].applicability must be APPLIES or DOES_NOT_APPLY.`);
    }
    if (!item.reason?.trim()) {
      throw new Error(`facts.candidateResolutions[${index}].reason is required.`);
    }
    return {
      sourceRecordId: item.sourceRecordId.trim(),
      applicability: item.applicability,
      reason: item.reason.trim(),
      ...(item.resolvedBy?.trim() ? { resolvedBy: item.resolvedBy.trim() } : {}),
    };
  });

  return {
    ...(value.medicine ? { medicine: { ...value.medicine } } : {}),
    ...(candidateResolutions ? { candidateResolutions } : {}),
  };
}
