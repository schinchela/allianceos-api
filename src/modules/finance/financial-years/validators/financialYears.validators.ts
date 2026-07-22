import {
  FinanceAccountingPeriodStatus,
  FinanceFinancialYearStatus,
  type CreateAccountingPeriodDto,
  type CreateFinancialYearDto,
  type UpdateAccountingPeriodDto,
  type UpdateFinancialYearDto,
} from "../types/financialYears.types";

function requiredString(value: unknown, field: string): string {
  const text = String(value || "").trim();

  if (!text) {
    throw new Error(`${field} is required.`);
  }

  return text;
}

function optionalString(value: unknown): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;

  const text = String(value).trim();

  return text || null;
}

function optionalBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null) return undefined;

  return Boolean(value);
}

function requiredNumber(value: unknown, field: string): number {
  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    throw new Error(`${field} must be a valid number.`);
  }

  return numberValue;
}

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    throw new Error("Value must be a valid number.");
  }

  return numberValue;
}

function validateDateRange(startDate: string, endDate: string) {
  if (new Date(startDate).getTime() > new Date(endDate).getTime()) {
    throw new Error("Start date cannot be after end date.");
  }
}

function validateFinancialYearStatus(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;

  const status = String(value).trim().toUpperCase();

  if (!Object.values(FinanceFinancialYearStatus).includes(status as any)) {
    throw new Error("Invalid financial year status.");
  }

  return status as CreateFinancialYearDto["status"];
}

function validatePeriodStatus(value: unknown) {
  if (value === undefined || value === null || value === "") return undefined;

  const status = String(value).trim().toUpperCase();

  if (!Object.values(FinanceAccountingPeriodStatus).includes(status as any)) {
    throw new Error("Invalid accounting period status.");
  }

  return status as CreateAccountingPeriodDto["status"];
}

export function validateCreateFinancialYearDto(
  body: any,
): CreateFinancialYearDto {
  const organizationId = requiredString(body.organizationId, "Organization");
  const yearCode = requiredString(body.yearCode, "Year code").toUpperCase();
  const yearName = requiredString(body.yearName, "Year name");
  const startDate = requiredString(body.startDate, "Start date");
  const endDate = requiredString(body.endDate, "End date");

  validateDateRange(startDate, endDate);

  return {
    organizationId,
    yearCode,
    yearName,
    startDate,
    endDate,
    status: validateFinancialYearStatus(body.status),
    isCurrent: optionalBoolean(body.isCurrent),
    notes: optionalString(body.notes),
    generatePeriods:
      body.generatePeriods === undefined ? true : Boolean(body.generatePeriods),
  };
}

export function validateUpdateFinancialYearDto(
  body: any,
): UpdateFinancialYearDto {
  const dto: UpdateFinancialYearDto = {};

  if (body.yearCode !== undefined) {
    dto.yearCode = requiredString(body.yearCode, "Year code").toUpperCase();
  }

  if (body.yearName !== undefined) {
    dto.yearName = requiredString(body.yearName, "Year name");
  }

  if (body.startDate !== undefined) {
    dto.startDate = requiredString(body.startDate, "Start date");
  }

  if (body.endDate !== undefined) {
    dto.endDate = requiredString(body.endDate, "End date");
  }

  if (dto.startDate && dto.endDate) {
    validateDateRange(dto.startDate, dto.endDate);
  }

  if (body.status !== undefined) {
    dto.status = validateFinancialYearStatus(body.status);
  }

  if (body.isCurrent !== undefined) {
    dto.isCurrent = optionalBoolean(body.isCurrent);
  }

  if (body.notes !== undefined) {
    dto.notes = optionalString(body.notes);
  }

  return dto;
}

export function validateCreateAccountingPeriodDto(
  body: any,
): CreateAccountingPeriodDto {
  const organizationId = requiredString(body.organizationId, "Organization");
  const financialYearId = requiredString(
    body.financialYearId,
    "Financial year",
  );
  const periodCode = requiredString(body.periodCode, "Period code").toUpperCase();
  const periodName = requiredString(body.periodName, "Period name");
  const periodNumber = requiredNumber(body.periodNumber, "Period number");
  const startDate = requiredString(body.startDate, "Start date");
  const endDate = requiredString(body.endDate, "End date");

  validateDateRange(startDate, endDate);

  return {
    organizationId,
    financialYearId,
    periodCode,
    periodName,
    periodType: String(body.periodType || "MONTH").trim().toUpperCase(),
    periodNumber,
    quarterNumber: optionalNumber(body.quarterNumber),
    startDate,
    endDate,
    status: validatePeriodStatus(body.status),
    isAdjustmentPeriod: optionalBoolean(body.isAdjustmentPeriod),
    notes: optionalString(body.notes),
  };
}

export function validateUpdateAccountingPeriodDto(
  body: any,
): UpdateAccountingPeriodDto {
  const dto: UpdateAccountingPeriodDto = {};

  if (body.periodCode !== undefined) {
    dto.periodCode = requiredString(body.periodCode, "Period code").toUpperCase();
  }

  if (body.periodName !== undefined) {
    dto.periodName = requiredString(body.periodName, "Period name");
  }

  if (body.periodType !== undefined) {
    dto.periodType = requiredString(body.periodType, "Period type").toUpperCase();
  }

  if (body.periodNumber !== undefined) {
    dto.periodNumber = requiredNumber(body.periodNumber, "Period number");
  }

  if (body.quarterNumber !== undefined) {
    dto.quarterNumber = optionalNumber(body.quarterNumber);
  }

  if (body.startDate !== undefined) {
    dto.startDate = requiredString(body.startDate, "Start date");
  }

  if (body.endDate !== undefined) {
    dto.endDate = requiredString(body.endDate, "End date");
  }

  if (dto.startDate && dto.endDate) {
    validateDateRange(dto.startDate, dto.endDate);
  }

  if (body.status !== undefined) {
    dto.status = validatePeriodStatus(body.status);
  }

  if (body.isAdjustmentPeriod !== undefined) {
    dto.isAdjustmentPeriod = optionalBoolean(body.isAdjustmentPeriod);
  }

  if (body.notes !== undefined) {
    dto.notes = optionalString(body.notes);
  }

  return dto;
}