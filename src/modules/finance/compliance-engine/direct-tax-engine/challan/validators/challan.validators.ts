import type {
  CreateDirectTaxChallanInput,
  CreateDirectTaxChallanLineInput,
  DirectTaxChallanListFilter,
  DirectTaxChallanStatus,
  MarkDirectTaxChallanPaidInput,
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

function numberValue(
  value: unknown,
  fieldName: string,
): number {
  const result = Number(value ?? 0);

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

function validateLine(
  line: Record<string, unknown>,
): CreateDirectTaxChallanLineInput {
  return {
    sourceType:
      (line.sourceType as CreateDirectTaxChallanLineInput["sourceType"]) ??
      "MANUAL",
    sourceDocumentId: optionalString(line.sourceDocumentId),
    sourceLineId: optionalString(line.sourceLineId),
    partyId: optionalString(line.partyId),
    partyName: optionalString(line.partyName),
    pan: optionalString(line.pan),
    paymentNatureCode: requiredString(
      line.paymentNatureCode,
      "paymentNatureCode",
    ),
    withholdingCode: requiredString(
      line.withholdingCode,
      "withholdingCode",
    ),
    challanCode: requiredString(
      line.challanCode,
      "challanCode",
    ),
    sectionReference: requiredString(
      line.sectionReference,
      "sectionReference",
    ),
    legacySectionReference: optionalString(
      line.legacySectionReference,
    ),
    taxableAmount: numberValue(
      line.taxableAmount,
      "taxableAmount",
    ),
    taxAmount: numberValue(
      line.taxAmount,
      "taxAmount",
    ),
    surchargeAmount: numberValue(
      line.surchargeAmount,
      "surchargeAmount",
    ),
    cessAmount: numberValue(
      line.cessAmount,
      "cessAmount",
    ),
    interestAmount: numberValue(
      line.interestAmount,
      "interestAmount",
    ),
    penaltyAmount: numberValue(
      line.penaltyAmount,
      "penaltyAmount",
    ),
    feeAmount: numberValue(
      line.feeAmount,
      "feeAmount",
    ),
    metadata: metadataValue(line.metadata),
  };
}

export function validateCreateDirectTaxChallan(
  value: unknown,
): CreateDirectTaxChallanInput {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error("Request body must be an object.");
  }

  const body = value as Record<string, unknown>;

  const linesRaw = body.lines;

  if (!Array.isArray(linesRaw) || linesRaw.length === 0) {
    throw new Error("At least one challan line is required.");
  }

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
    challanNumber: optionalString(body.challanNumber),
    challanCode: requiredString(
      body.challanCode,
      "challanCode",
    ),
    sectionReference: requiredString(
      body.sectionReference,
      "sectionReference",
    ),
    legacySectionReference: optionalString(
      body.legacySectionReference,
    ),
    assessmentYear: optionalString(body.assessmentYear),
    taxPeriodFrom: requiredString(
      body.taxPeriodFrom,
      "taxPeriodFrom",
    ),
    taxPeriodTo: requiredString(
      body.taxPeriodTo,
      "taxPeriodTo",
    ),
    dueDate: optionalString(body.dueDate),
    remarks: optionalString(body.remarks),
    metadata: metadataValue(body.metadata),
    lines: linesRaw.map((line) =>
      validateLine(line as Record<string, unknown>),
    ),
  };
}

export function validateMarkDirectTaxChallanPaid(
  value: unknown,
): MarkDirectTaxChallanPaidInput {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new Error("Request body must be an object.");
  }

  const body = value as Record<string, unknown>;

  return {
    paymentDate: requiredString(
      body.paymentDate,
      "paymentDate",
    ),
    cin: optionalString(body.cin),
    bsrCode: optionalString(body.bsrCode),
    bankReferenceNumber: optionalString(
      body.bankReferenceNumber,
    ),
    remarks: optionalString(body.remarks),
  };
}

export function buildDirectTaxChallanListFilter(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  financialYearId?: string | null;
  challanCode?: string | null;
  sectionReference?: string | null;
  status?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
}): DirectTaxChallanListFilter {
  return {
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    organizationId: params.organizationId,
    financialYearId: params.financialYearId ?? null,
    challanCode: params.challanCode ?? null,
    sectionReference: params.sectionReference ?? null,
    status: (params.status as DirectTaxChallanStatus | null) ?? null,
    fromDate: params.fromDate ?? null,
    toDate: params.toDate ?? null,
  };
}