import type {
  DirectTaxCertificate,
} from "../entities";

import type {
  CertificateConsumptionSearchFilters,
  CertificateSearchFilters,
} from "../repositories";

import type {
  CreateCertificateInput,
} from "../services";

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
): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

function optionalNumber(
  value: unknown,
  fieldName: string,
): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const result = Number(value);

  if (!Number.isFinite(result) || result < 0) {
    throw new Error(`${fieldName} must be a non-negative number.`);
  }

  return result;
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

export function validateCreateDirectTaxCertificate(
  value: unknown,
): CreateCertificateInput {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error("Request body must be an object.");
  }

  const body = value as Record<string, unknown>;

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

    certificateNumber: requiredString(
      body.certificateNumber,
      "certificateNumber",
    ),

    certificateType: requiredString(
      body.certificateType,
      "certificateType",
    ) as DirectTaxCertificate["certificateType"],

    authorityName: optionalString(body.authorityName),

    authorityReference: optionalString(
      body.authorityReference,
    ),

    authorityOrderNumber: optionalString(
      body.authorityOrderNumber,
    ),

    partyId: optionalString(body.partyId),

    partyCode: optionalString(body.partyCode),

    partyName: requiredString(
      body.partyName,
      "partyName",
    ),

    pan: optionalString(body.pan),

    tan: optionalString(body.tan),

    residency: optionalString(body.residency),

    withholdingCode: requiredString(
      body.withholdingCode,
      "withholdingCode",
    ),

    paymentNatureCode: requiredString(
      body.paymentNatureCode,
      "paymentNatureCode",
    ),

    sectionReference: optionalString(
      body.sectionReference,
    ),

    taxMechanism: requiredString(
      body.taxMechanism,
      "taxMechanism",
    ),

    issueDate: optionalString(body.issueDate),

    effectiveFrom: requiredString(
      body.effectiveFrom,
      "effectiveFrom",
    ),

    effectiveTo: requiredString(
      body.effectiveTo,
      "effectiveTo",
    ),

    approvedRatePercent: optionalNumber(
      body.approvedRatePercent,
      "approvedRatePercent",
    ),

    approvedAmountLimit: optionalNumber(
      body.approvedAmountLimit,
      "approvedAmountLimit",
    ),

    currencyCode:
      optionalString(body.currencyCode) ?? "INR",

    status:
      (optionalString(body.status) as DirectTaxCertificate["status"]) ??
      "ACTIVE",

    cancelledAt: optionalString(body.cancelledAt),

    expiredAt: optionalString(body.expiredAt),

    remarks: optionalString(body.remarks),

    certificateDocumentId: optionalString(
      body.certificateDocumentId,
    ),

    certificateDocumentName: optionalString(
      body.certificateDocumentName,
    ),

    metadata: metadataValue(body.metadata),

    createdBy: optionalString(body.createdBy),

    updatedBy: optionalString(body.updatedBy),
  };
}

export function validateUpdateDirectTaxCertificate(
  current: DirectTaxCertificate,
  value: unknown,
): DirectTaxCertificate {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error("Request body must be an object.");
  }

  const body = value as Record<string, unknown>;

  return {
    ...current,

    certificateNumber:
      optionalString(body.certificateNumber) ??
      current.certificateNumber,

    certificateType:
      (optionalString(body.certificateType) as
        | DirectTaxCertificate["certificateType"]
        | undefined) ?? current.certificateType,

    authorityName:
      optionalString(body.authorityName) ??
      current.authorityName,

    authorityReference:
      optionalString(body.authorityReference) ??
      current.authorityReference,

    authorityOrderNumber:
      optionalString(body.authorityOrderNumber) ??
      current.authorityOrderNumber,

    partyId:
      optionalString(body.partyId) ??
      current.partyId,

    partyCode:
      optionalString(body.partyCode) ??
      current.partyCode,

    partyName:
      optionalString(body.partyName) ??
      current.partyName,

    pan:
      optionalString(body.pan) ??
      current.pan,

    tan:
      optionalString(body.tan) ??
      current.tan,

    residency:
      optionalString(body.residency) ??
      current.residency,

    withholdingCode:
      optionalString(body.withholdingCode) ??
      current.withholdingCode,

    paymentNatureCode:
      optionalString(body.paymentNatureCode) ??
      current.paymentNatureCode,

    sectionReference:
      optionalString(body.sectionReference) ??
      current.sectionReference,

    taxMechanism:
      optionalString(body.taxMechanism) ??
      current.taxMechanism,

    issueDate:
      optionalString(body.issueDate) ??
      current.issueDate,

    effectiveFrom:
      optionalString(body.effectiveFrom) ??
      current.effectiveFrom,

    effectiveTo:
      optionalString(body.effectiveTo) ??
      current.effectiveTo,

    approvedRatePercent:
      optionalNumber(
        body.approvedRatePercent,
        "approvedRatePercent",
      ) ?? current.approvedRatePercent,

    approvedAmountLimit:
      optionalNumber(
        body.approvedAmountLimit,
        "approvedAmountLimit",
      ) ?? current.approvedAmountLimit,

    currencyCode:
      optionalString(body.currencyCode) ??
      current.currencyCode,

    status:
      (optionalString(body.status) as
        | DirectTaxCertificate["status"]
        | undefined) ?? current.status,

    cancelledAt:
      optionalString(body.cancelledAt) ??
      current.cancelledAt,

    expiredAt:
      optionalString(body.expiredAt) ??
      current.expiredAt,

    remarks:
      optionalString(body.remarks) ??
      current.remarks,

    certificateDocumentId:
      optionalString(body.certificateDocumentId) ??
      current.certificateDocumentId,

    certificateDocumentName:
      optionalString(body.certificateDocumentName) ??
      current.certificateDocumentName,

    metadata:
      metadataValue(body.metadata) ??
      current.metadata,
  };
}

export function buildCertificateFilters(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId?: string | null;
  financialYearId?: string | null;
  partyId?: string | null;
  pan?: string | null;
  withholdingCode?: string | null;
  paymentNatureCode?: string | null;
  certificateNumber?: string | null;
  status?: string | null;
}): CertificateSearchFilters {
  return {
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    organizationId: params.organizationId ?? undefined,
    financialYearId: params.financialYearId ?? undefined,
    partyId: params.partyId ?? undefined,
    pan: params.pan ?? undefined,
    withholdingCode: params.withholdingCode ?? undefined,
    paymentNatureCode:
      params.paymentNatureCode ?? undefined,
    certificateNumber:
      params.certificateNumber ?? undefined,
    status: params.status ?? undefined,
  };
}

export function buildCertificateConsumptionFilters(params: {
  tenantId: string;
  financeTenantId: string;
  certificateId?: string | null;
  sourceModule?: string | null;
  sourceDocumentId?: string | null;
  partyId?: string | null;
  pan?: string | null;
  status?: string | null;
}): CertificateConsumptionSearchFilters {
  return {
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    certificateId: params.certificateId ?? undefined,
    sourceModule: params.sourceModule ?? undefined,
    sourceDocumentId:
      params.sourceDocumentId ?? undefined,
    partyId: params.partyId ?? undefined,
    pan: params.pan ?? undefined,
    status: params.status ?? undefined,
  };
}