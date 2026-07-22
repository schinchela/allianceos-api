import type {
  CreateDirectTaxReturnInput,
  DirectTaxReturnListFilter,
  DirectTaxReturnStatus,
  MarkDirectTaxReturnFiledInput,
} from "../entities";

function requiredString(
  value: unknown,
  fieldName: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
}

function optionalString(
  value: unknown,
): string | null {
  if (value === undefined || value === null) {
    return null;
  }

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : null;
}

function metadataValue(
  value: unknown,
): Record<string, unknown> | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return undefined;
}

export function validateCreateDirectTaxReturn(
  value: unknown,
): CreateDirectTaxReturnInput {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error("Request body must be an object.");
  }

  const body = value as Record<string, unknown>;
  const challanIdsRaw = body.challanIds;

  if (
    !Array.isArray(challanIdsRaw) ||
    challanIdsRaw.length === 0
  ) {
    throw new Error("At least one challan id is required.");
  }

  const challanIds = challanIdsRaw.map((id) =>
    requiredString(id, "challanId"),
  );

  return {
    tenantId: requiredString(body.tenantId, "tenantId"),
    financeTenantId: requiredString(
      body.financeTenantId,
      "financeTenantId",
    ),
    organizationId: requiredString(
      body.organizationId,
      "organizationId",
    ),
    financialYearId: requiredString(
      body.financialYearId,
      "financialYearId",
    ),
    returnNumber: optionalString(body.returnNumber),
    returnType: requiredString(body.returnType, "returnType"),
    formCode: requiredString(body.formCode, "formCode"),
    sectionReference: requiredString(
      body.sectionReference,
      "sectionReference",
    ),
    legacySectionReference: optionalString(
      body.legacySectionReference,
    ),
    assessmentYear: optionalString(body.assessmentYear),
    quarter: optionalString(body.quarter),
    periodFrom: requiredString(body.periodFrom, "periodFrom"),
    periodTo: requiredString(body.periodTo, "periodTo"),
    remarks: optionalString(body.remarks),
    metadata: metadataValue(body.metadata),
    challanIds,
  };
}

export function validateMarkDirectTaxReturnFiled(
  value: unknown,
): MarkDirectTaxReturnFiledInput {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error("Request body must be an object.");
  }

  const body = value as Record<string, unknown>;

  return {
    filedAt: optionalString(body.filedAt),
    acknowledgementNumber: requiredString(
      body.acknowledgementNumber,
      "acknowledgementNumber",
    ),
    filingReferenceNumber: optionalString(
      body.filingReferenceNumber,
    ),
    remarks: optionalString(body.remarks),
  };
}

export function buildDirectTaxReturnListFilter(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  returnType?: string | null;
  formCode?: string | null;
  status?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}): DirectTaxReturnListFilter {
  return {
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    organizationId: params.organizationId,
    financialYearId: params.financialYearId ?? null,
    returnType: params.returnType ?? null,
    formCode: params.formCode ?? null,
    status: (params.status as DirectTaxReturnStatus | null) ?? null,
    fromDate: params.fromDate ?? null,
    toDate: params.toDate ?? null,
  };
}