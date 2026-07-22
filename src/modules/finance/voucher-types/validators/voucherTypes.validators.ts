import {
  PostingDirection,
  PostingMode,
  VoucherBehavior,
  VoucherBusinessProcess,
  VoucherDefaultStatus,
  VoucherOrigin,
  VoucherScope,
  VoucherTransactionCategory,
  VoucherTypeStatus,
  WorkflowType,
  type CreateVoucherTypeDto,
  type UpdateVoucherTypeDto,
} from "../types/voucherTypes.types";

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

function optionalNumber(value: unknown): number | null | undefined {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;

  const numberValue = Number(value);

  if (!Number.isFinite(numberValue)) {
    throw new Error("Value must be a valid number.");
  }

  return numberValue;
}

function optionalUpper(value: unknown): string | null | undefined {
  const text = optionalString(value);

  if (text === undefined || text === null) {
    return text;
  }

  return text.toUpperCase();
}

function requiredEnum<T extends Record<string, string>>(
  value: unknown,
  field: string,
  allowed: T,
): T[keyof T] {
  const text = requiredString(value, field).toUpperCase();

  if (!Object.values(allowed).includes(text)) {
    throw new Error(`Invalid ${field}.`);
  }

  return text as T[keyof T];
}

function optionalEnum<T extends Record<string, string>>(
  value: unknown,
  field: string,
  allowed: T,
): T[keyof T] | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const text = String(value).trim().toUpperCase();

  if (!Object.values(allowed).includes(text)) {
    throw new Error(`Invalid ${field}.`);
  }

  return text as T[keyof T];
}

export function validateCreateVoucherTypeDto(body: any): CreateVoucherTypeDto {
  return {
    organizationId: requiredString(body.organizationId, "Organization"),

    voucherCode: requiredString(body.voucherCode, "Voucher code").toUpperCase(),
    voucherName: requiredString(body.voucherName, "Voucher name"),
    shortName: optionalString(body.shortName),

    transactionCategory: requiredEnum(
      body.transactionCategory,
      "transaction category",
      VoucherTransactionCategory,
    ),

    businessProcess: requiredEnum(
      body.businessProcess,
      "business process",
      VoucherBusinessProcess,
    ),

    voucherOrigin: requiredEnum(
      body.voucherOrigin,
      "voucher origin",
      VoucherOrigin,
    ),

    voucherBehavior:
      optionalEnum(body.voucherBehavior, "voucher behavior", VoucherBehavior) ||
      "GENERAL",

    postingDirection:
      optionalEnum(body.postingDirection, "posting direction", PostingDirection) ||
      "BOTH",

    postingMode:
      optionalEnum(body.postingMode, "posting mode", PostingMode) || "MANUAL",

    workflowType:
      optionalEnum(body.workflowType, "workflow type", WorkflowType) || "NONE",

    sourceModule: String(body.sourceModule || "FINANCE").trim().toUpperCase(),

    voucherScope:
      optionalEnum(body.voucherScope, "voucher scope", VoucherScope) ||
      "ORGANIZATION",

    description: optionalString(body.description),
    notes: optionalString(body.notes),

    isSystem: optionalBoolean(body.isSystem),
    isActive: optionalBoolean(body.isActive),

    allowManualNumbering: optionalBoolean(body.allowManualNumbering),
    autoNumberingEnabled: optionalBoolean(body.autoNumberingEnabled),
    defaultNumberSeriesId: optionalString(body.defaultNumberSeriesId),

    allowBackDate: optionalBoolean(body.allowBackDate),
    backDateLimitDays: optionalNumber(body.backDateLimitDays),

    allowFutureDate: optionalBoolean(body.allowFutureDate),
    futureDateLimitDays: optionalNumber(body.futureDateLimitDays),

    approvalRequired: optionalBoolean(body.approvalRequired),
    approvalWorkflowCode: optionalUpper(body.approvalWorkflowCode),

    reverseAllowed: optionalBoolean(body.reverseAllowed),
    cancellationAllowed: optionalBoolean(body.cancellationAllowed),
    editAfterPostingAllowed: optionalBoolean(body.editAfterPostingAllowed),
    deleteBeforePostingAllowed: optionalBoolean(body.deleteBeforePostingAllowed),

    narrationRequired: optionalBoolean(body.narrationRequired),
    referenceRequired: optionalBoolean(body.referenceRequired),

    chequeDetailsRequired: optionalBoolean(body.chequeDetailsRequired),
    bankAccountRequired: optionalBoolean(body.bankAccountRequired),

    gstApplicable: optionalBoolean(body.gstApplicable),
    tdsApplicable: optionalBoolean(body.tdsApplicable),
    tcsApplicable: optionalBoolean(body.tcsApplicable),

    costCentreRequired: optionalBoolean(body.costCentreRequired),
    projectRequired: optionalBoolean(body.projectRequired),
    departmentRequired: optionalBoolean(body.departmentRequired),
    profitCentreRequired: optionalBoolean(body.profitCentreRequired),

    defaultStatus:
      optionalEnum(body.defaultStatus, "default status", VoucherDefaultStatus) ||
      "DRAFT",

    postingRuleCode: optionalUpper(body.postingRuleCode),
    postingRuleId: optionalString(body.postingRuleId),

    printTemplateCode: optionalUpper(body.printTemplateCode),
    printTemplateId: optionalString(body.printTemplateId),

    sequenceNumber: optionalNumber(body.sequenceNumber) ?? 0,
    color: optionalString(body.color),
    icon: optionalString(body.icon),

    status:
      optionalEnum(body.status, "voucher type status", VoucherTypeStatus) ||
      "ACTIVE",
  };
}

export function validateUpdateVoucherTypeDto(body: any): UpdateVoucherTypeDto {
  const dto: UpdateVoucherTypeDto = {};

  if (body.voucherCode !== undefined) {
    dto.voucherCode = requiredString(
      body.voucherCode,
      "Voucher code",
    ).toUpperCase();
  }

  if (body.voucherName !== undefined) {
    dto.voucherName = requiredString(body.voucherName, "Voucher name");
  }

  if (body.shortName !== undefined) {
    dto.shortName = optionalString(body.shortName);
  }

  if (body.transactionCategory !== undefined) {
    dto.transactionCategory = requiredEnum(
      body.transactionCategory,
      "transaction category",
      VoucherTransactionCategory,
    );
  }

  if (body.businessProcess !== undefined) {
    dto.businessProcess = requiredEnum(
      body.businessProcess,
      "business process",
      VoucherBusinessProcess,
    );
  }

  if (body.voucherOrigin !== undefined) {
    dto.voucherOrigin = requiredEnum(
      body.voucherOrigin,
      "voucher origin",
      VoucherOrigin,
    );
  }

  if (body.voucherBehavior !== undefined) {
    dto.voucherBehavior = optionalEnum(
      body.voucherBehavior,
      "voucher behavior",
      VoucherBehavior,
    );
  }

  if (body.postingDirection !== undefined) {
    dto.postingDirection = optionalEnum(
      body.postingDirection,
      "posting direction",
      PostingDirection,
    );
  }

  if (body.postingMode !== undefined) {
    dto.postingMode = optionalEnum(
      body.postingMode,
      "posting mode",
      PostingMode,
    );
  }

  if (body.workflowType !== undefined) {
    dto.workflowType = optionalEnum(
      body.workflowType,
      "workflow type",
      WorkflowType,
    );
  }

  if (body.sourceModule !== undefined) {
    dto.sourceModule = requiredString(
      body.sourceModule,
      "Source module",
    ).toUpperCase();
  }

  if (body.voucherScope !== undefined) {
    dto.voucherScope = optionalEnum(
      body.voucherScope,
      "voucher scope",
      VoucherScope,
    );
  }

  if (body.description !== undefined) {
    dto.description = optionalString(body.description);
  }

  if (body.notes !== undefined) {
    dto.notes = optionalString(body.notes);
  }

  if (body.isSystem !== undefined) {
    dto.isSystem = optionalBoolean(body.isSystem);
  }

  if (body.isActive !== undefined) {
    dto.isActive = optionalBoolean(body.isActive);
  }

  if (body.allowManualNumbering !== undefined) {
    dto.allowManualNumbering = optionalBoolean(body.allowManualNumbering);
  }

  if (body.autoNumberingEnabled !== undefined) {
    dto.autoNumberingEnabled = optionalBoolean(body.autoNumberingEnabled);
  }

  if (body.defaultNumberSeriesId !== undefined) {
    dto.defaultNumberSeriesId = optionalString(body.defaultNumberSeriesId);
  }

  if (body.allowBackDate !== undefined) {
    dto.allowBackDate = optionalBoolean(body.allowBackDate);
  }

  if (body.backDateLimitDays !== undefined) {
    dto.backDateLimitDays = optionalNumber(body.backDateLimitDays);
  }

  if (body.allowFutureDate !== undefined) {
    dto.allowFutureDate = optionalBoolean(body.allowFutureDate);
  }

  if (body.futureDateLimitDays !== undefined) {
    dto.futureDateLimitDays = optionalNumber(body.futureDateLimitDays);
  }

  if (body.approvalRequired !== undefined) {
    dto.approvalRequired = optionalBoolean(body.approvalRequired);
  }

  if (body.approvalWorkflowCode !== undefined) {
    dto.approvalWorkflowCode = optionalUpper(body.approvalWorkflowCode);
  }

  if (body.reverseAllowed !== undefined) {
    dto.reverseAllowed = optionalBoolean(body.reverseAllowed);
  }

  if (body.cancellationAllowed !== undefined) {
    dto.cancellationAllowed = optionalBoolean(body.cancellationAllowed);
  }

  if (body.editAfterPostingAllowed !== undefined) {
    dto.editAfterPostingAllowed = optionalBoolean(
      body.editAfterPostingAllowed,
    );
  }

  if (body.deleteBeforePostingAllowed !== undefined) {
    dto.deleteBeforePostingAllowed = optionalBoolean(
      body.deleteBeforePostingAllowed,
    );
  }

  if (body.narrationRequired !== undefined) {
    dto.narrationRequired = optionalBoolean(body.narrationRequired);
  }

  if (body.referenceRequired !== undefined) {
    dto.referenceRequired = optionalBoolean(body.referenceRequired);
  }

  if (body.chequeDetailsRequired !== undefined) {
    dto.chequeDetailsRequired = optionalBoolean(body.chequeDetailsRequired);
  }

  if (body.bankAccountRequired !== undefined) {
    dto.bankAccountRequired = optionalBoolean(body.bankAccountRequired);
  }

  if (body.gstApplicable !== undefined) {
    dto.gstApplicable = optionalBoolean(body.gstApplicable);
  }

  if (body.tdsApplicable !== undefined) {
    dto.tdsApplicable = optionalBoolean(body.tdsApplicable);
  }

  if (body.tcsApplicable !== undefined) {
    dto.tcsApplicable = optionalBoolean(body.tcsApplicable);
  }

  if (body.costCentreRequired !== undefined) {
    dto.costCentreRequired = optionalBoolean(body.costCentreRequired);
  }

  if (body.projectRequired !== undefined) {
    dto.projectRequired = optionalBoolean(body.projectRequired);
  }

  if (body.departmentRequired !== undefined) {
    dto.departmentRequired = optionalBoolean(body.departmentRequired);
  }

  if (body.profitCentreRequired !== undefined) {
    dto.profitCentreRequired = optionalBoolean(body.profitCentreRequired);
  }

  if (body.defaultStatus !== undefined) {
    dto.defaultStatus = optionalEnum(
      body.defaultStatus,
      "default status",
      VoucherDefaultStatus,
    );
  }

  if (body.postingRuleCode !== undefined) {
    dto.postingRuleCode = optionalUpper(body.postingRuleCode);
  }

  if (body.postingRuleId !== undefined) {
    dto.postingRuleId = optionalString(body.postingRuleId);
  }

  if (body.printTemplateCode !== undefined) {
    dto.printTemplateCode = optionalUpper(body.printTemplateCode);
  }

  if (body.printTemplateId !== undefined) {
    dto.printTemplateId = optionalString(body.printTemplateId);
  }

  if (body.sequenceNumber !== undefined) {
    dto.sequenceNumber = optionalNumber(body.sequenceNumber) ?? 0;
  }

  if (body.color !== undefined) {
    dto.color = optionalString(body.color);
  }

  if (body.icon !== undefined) {
    dto.icon = optionalString(body.icon);
  }

  if (body.status !== undefined) {
    dto.status = optionalEnum(
      body.status,
      "voucher type status",
      VoucherTypeStatus,
    );
  }

  return dto;
}