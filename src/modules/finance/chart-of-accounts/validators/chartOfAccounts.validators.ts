import type {
  CreateAccountDto,
  UpdateAccountDto,
} from "../dto/account.dto";
import type {
  CreateAccountGroupDto,
  UpdateAccountGroupDto,
} from "../dto/accountGroup.dto";
import type {
  FinanceAccountType,
  FinanceNaturalBalance,
  FinanceRecordStatus,
} from "../types/chartOfAccounts.types";

import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";



function isObject(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function throwIfErrors(
  errors: Record<string, string>,
): void {
  if (Object.keys(errors).length > 0) {
    throw new FinanceValidationError(
      errors,
    );
  }
}

function assertAtLeastOneField(
  input: Record<string, unknown>,
  allowedFields: readonly string[],
  errors: Record<string, string>,
): void {
  const hasField = allowedFields.some(
    (field) => input[field] !== undefined,
  );

  if (!hasField) {
    errors.body =
      "At least one supported field must be provided.";
  }
}

function requiredString(
  value: unknown,
  field: string,
  errors: Record<string, string>,
  options?: {
    maxLength?: number;
  },
): string {
  if (
    typeof value !== "string" ||
    value.trim().length === 0
  ) {
    errors[field] = "Required.";
    return "";
  }

  const trimmed = value.trim();

  if (
    options?.maxLength &&
    trimmed.length > options.maxLength
  ) {
    errors[field] =
      `Must not exceed ${options.maxLength} characters.`;
  }

  return trimmed;
}

function optionalString(
  value: unknown,
  field: string,
  errors: Record<string, string>,
  options?: {
    maxLength?: number;
  },
): string | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (typeof value !== "string") {
    errors[field] =
      "Must be a string.";
    return undefined;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  if (
    options?.maxLength &&
    trimmed.length > options.maxLength
  ) {
    errors[field] =
      `Must not exceed ${options.maxLength} characters.`;
  }

  return trimmed;
}

function optionalBoolean(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): boolean | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "boolean") {
    errors[field] =
      "Must be a boolean.";
    return undefined;
  }

  return value;
}

function optionalInteger(
  value: unknown,
  field: string,
  errors: Record<string, string>,
  min: number,
  max: number,
): number | null | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (value === null) {
    return null;
  }

  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < min ||
    value > max
  ) {
    errors[field] =
      `Must be an integer between ${min} and ${max}.`;
    return undefined;
  }

  return value;
}

function requiredAccountType(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceAccountType {
  const parsed = optionalAccountType(
    value,
    field,
    errors,
  );

  if (!parsed) {
    errors[field] = "Required.";
    return "ASSET";
  }

  return parsed;
}

function optionalAccountType(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceAccountType | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (
    value !== "ASSET" &&
    value !== "LIABILITY" &&
    value !== "EQUITY" &&
    value !== "INCOME" &&
    value !== "EXPENSE"
  ) {
    errors[field] =
      "Must be ASSET, LIABILITY, EQUITY, INCOME, or EXPENSE.";
    return undefined;
  }

  return value;
}

function requiredNaturalBalance(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceNaturalBalance {
  const parsed = optionalNaturalBalance(
    value,
    field,
    errors,
  );

  if (!parsed) {
    errors[field] = "Required.";
    return "DEBIT";
  }

  return parsed;
}

function optionalNaturalBalance(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceNaturalBalance | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (
    value !== "DEBIT" &&
    value !== "CREDIT"
  ) {
    errors[field] =
      "Must be DEBIT or CREDIT.";
    return undefined;
  }

  return value;
}

function optionalRecordStatus(
  value: unknown,
  field: string,
  errors: Record<string, string>,
): FinanceRecordStatus | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (
    value !== "ACTIVE" &&
    value !== "INACTIVE"
  ) {
    errors[field] =
      "Must be ACTIVE or INACTIVE.";
    return undefined;
  }

  return value;
}

function validateCode(
  value: string,
  field: string,
  errors: Record<string, string>,
): string {
  const normalized =
    value.toUpperCase();

  if (
    !/^[A-Z0-9][A-Z0-9._/-]*$/.test(
      normalized,
    )
  ) {
    errors[field] =
      "Must start with a letter or number and may contain only letters, numbers, dots, underscores, hyphens, or slashes.";
  }

  return normalized;
}

function rejectLegacyOpeningBalanceFields(
  input: Record<string, unknown>,
  errors: Record<string, string>,
): void {
  if (
    input.openingBalance !== undefined
  ) {
    errors.openingBalance =
      "Opening balances must be created through the Opening Balance Engine.";
  }

  if (
    input.openingBalanceType !==
    undefined
  ) {
    errors.openingBalanceType =
      "Opening balance direction is managed by the Opening Balance Engine.";
  }
}

function validateCreateAccountCombination(
  dto: CreateAccountDto,
  errors: Record<string, string>,
): void {
  const postingAllowed =
    dto.postingAllowed ?? true;

  const controlAccount =
    dto.controlAccount ?? false;

  const reconciliationRequired =
    dto.reconciliationRequired ?? false;

  const cashAccount =
    dto.cashAccount ?? false;

  const bankAccount =
    dto.bankAccount ?? false;

  if (cashAccount && bankAccount) {
    errors.cashAccount =
      "An account cannot be classified as both cash and bank.";
    errors.bankAccount =
      "An account cannot be classified as both cash and bank.";
  }

  if (
    controlAccount &&
    (cashAccount || bankAccount)
  ) {
    errors.controlAccount =
      "A control account cannot also be classified as cash or bank.";
  }

  if (
    (cashAccount || bankAccount) &&
    dto.accountType !== "ASSET"
  ) {
    errors.accountType =
      "Cash and bank accounts must have account type ASSET.";
  }

  if (
    (cashAccount || bankAccount) &&
    dto.naturalBalance !== "DEBIT"
  ) {
    errors.naturalBalance =
      "Cash and bank accounts must have a DEBIT natural balance.";
  }

  if (
    (cashAccount || bankAccount) &&
    !postingAllowed
  ) {
    errors.postingAllowed =
      "Cash and bank accounts must allow posting.";
  }

  if (
    bankAccount &&
    !reconciliationRequired
  ) {
    errors.reconciliationRequired =
      "Bank accounts must require reconciliation.";
  }
}

function validatePartialAccountCombination(
  input: Record<string, unknown>,
  errors: Record<string, string>,
): void {
  if (
    input.cashAccount === true &&
    input.bankAccount === true
  ) {
    errors.cashAccount =
      "An account cannot be classified as both cash and bank.";
    errors.bankAccount =
      "An account cannot be classified as both cash and bank.";
  }

  if (
    input.controlAccount === true &&
    (input.cashAccount === true ||
      input.bankAccount === true)
  ) {
    errors.controlAccount =
      "A control account cannot also be classified as cash or bank.";
  }

  if (
    (input.cashAccount === true ||
      input.bankAccount === true) &&
    input.accountType !== undefined &&
    input.accountType !== "ASSET"
  ) {
    errors.accountType =
      "Cash and bank accounts must have account type ASSET.";
  }

  if (
    (input.cashAccount === true ||
      input.bankAccount === true) &&
    input.naturalBalance !== undefined &&
    input.naturalBalance !== "DEBIT"
  ) {
    errors.naturalBalance =
      "Cash and bank accounts must have a DEBIT natural balance.";
  }

  if (
    (input.cashAccount === true ||
      input.bankAccount === true) &&
    input.postingAllowed === false
  ) {
    errors.postingAllowed =
      "Cash and bank accounts must allow posting.";
  }

  if (
    input.bankAccount === true &&
    input.reconciliationRequired === false
  ) {
    errors.reconciliationRequired =
      "Bank accounts must require reconciliation.";
  }
}

export function validateCreateAccountGroupDto(
  input: unknown,
): CreateAccountGroupDto {
  const errors: Record<string, string> =
    {};

  if (!isObject(input)) {
    throw new FinanceValidationError({
  body:
    "Request body must be an object.",
});
  }

  const groupCode = validateCode(
    requiredString(
      input.groupCode,
      "groupCode",
      errors,
      {
        maxLength: 80,
      },
    ),
    "groupCode",
    errors,
  );

  const dto: CreateAccountGroupDto = {
    parentGroupId: optionalString(
      input.parentGroupId,
      "parentGroupId",
      errors,
      {
        maxLength: 128,
      },
    ),
    groupCode,
    groupName: requiredString(
      input.groupName,
      "groupName",
      errors,
      {
        maxLength: 200,
      },
    ),
    groupType: requiredAccountType(
      input.groupType,
      "groupType",
      errors,
    ),
    naturalBalance:
      requiredNaturalBalance(
        input.naturalBalance,
        "naturalBalance",
        errors,
      ),

    // Retained only for request compatibility.
    // The service derives the canonical level.
    level: optionalInteger(
      input.level,
      "level",
      errors,
      1,
      20,
    ),

    displayOrder: optionalInteger(
      input.displayOrder,
      "displayOrder",
      errors,
      0,
      999999,
    ),
    isSystem: optionalBoolean(
      input.isSystem,
      "isSystem",
      errors,
    ),
  };

  throwIfErrors(errors);

  return dto;
}

export function validateUpdateAccountGroupDto(
  input: unknown,
): UpdateAccountGroupDto {
  const errors: Record<string, string> =
    {};

  if (!isObject(input)) {
    throw new FinanceValidationError({
  body:
    "Request body must be an object.",
});
  }

  assertAtLeastOneField(
    input,
    [
      "parentGroupId",
      "groupCode",
      "groupName",
      "groupType",
      "naturalBalance",
      "level",
      "displayOrder",
      "isSystem",
      "status",
    ],
    errors,
  );

  const dto: UpdateAccountGroupDto = {
    parentGroupId: optionalString(
      input.parentGroupId,
      "parentGroupId",
      errors,
      {
        maxLength: 128,
      },
    ),

    groupCode:
      input.groupCode === undefined
        ? undefined
        : validateCode(
            requiredString(
              input.groupCode,
              "groupCode",
              errors,
              {
                maxLength: 80,
              },
            ),
            "groupCode",
            errors,
          ),

    groupName:
      input.groupName === undefined
        ? undefined
        : requiredString(
            input.groupName,
            "groupName",
            errors,
            {
              maxLength: 200,
            },
          ),

    groupType: optionalAccountType(
      input.groupType,
      "groupType",
      errors,
    ),

    naturalBalance:
      optionalNaturalBalance(
        input.naturalBalance,
        "naturalBalance",
        errors,
      ),

    // Retained only for request compatibility.
    // The service ignores client-supplied levels.
    level: optionalInteger(
      input.level,
      "level",
      errors,
      1,
      20,
    ),

    displayOrder: optionalInteger(
      input.displayOrder,
      "displayOrder",
      errors,
      0,
      999999,
    ),

    isSystem: optionalBoolean(
      input.isSystem,
      "isSystem",
      errors,
    ),

    status: optionalRecordStatus(
      input.status,
      "status",
      errors,
    ),
  };

  throwIfErrors(errors);

  return dto;
}

export function validateCreateAccountDto(
  input: unknown,
): CreateAccountDto {
  const errors: Record<string, string> =
    {};

  if (!isObject(input)) {
    throw new FinanceValidationError({
  body:
    "Request body must be an object.",
});
  }

  rejectLegacyOpeningBalanceFields(
    input,
    errors,
  );

  const accountCode = validateCode(
    requiredString(
      input.accountCode,
      "accountCode",
      errors,
      {
        maxLength: 80,
      },
    ),
    "accountCode",
    errors,
  );

  const dto: CreateAccountDto = {
    groupId: requiredString(
      input.groupId,
      "groupId",
      errors,
      {
        maxLength: 128,
      },
    ),

    parentAccountId: optionalString(
      input.parentAccountId,
      "parentAccountId",
      errors,
      {
        maxLength: 128,
      },
    ),

    accountCode,

    accountName: requiredString(
      input.accountName,
      "accountName",
      errors,
      {
        maxLength: 200,
      },
    ),

    shortName: optionalString(
      input.shortName,
      "shortName",
      errors,
      {
        maxLength: 120,
      },
    ),

    accountType: requiredAccountType(
      input.accountType,
      "accountType",
      errors,
    ),

    naturalBalance:
      requiredNaturalBalance(
        input.naturalBalance,
        "naturalBalance",
        errors,
      ),

    postingAllowed: optionalBoolean(
      input.postingAllowed,
      "postingAllowed",
      errors,
    ),

    controlAccount: optionalBoolean(
      input.controlAccount,
      "controlAccount",
      errors,
    ),

    reconciliationRequired:
      optionalBoolean(
        input.reconciliationRequired,
        "reconciliationRequired",
        errors,
      ),

    cashAccount: optionalBoolean(
      input.cashAccount,
      "cashAccount",
      errors,
    ),

    bankAccount: optionalBoolean(
      input.bankAccount,
      "bankAccount",
      errors,
    ),

    isSystem: optionalBoolean(
      input.isSystem,
      "isSystem",
      errors,
    ),
  };

  validateCreateAccountCombination(
    dto,
    errors,
  );

  throwIfErrors(errors);

  return dto;
}

export function validateUpdateAccountDto(
  input: unknown,
): UpdateAccountDto {
  const errors: Record<string, string> =
    {};

  if (!isObject(input)) {
    throw new FinanceValidationError({
  body:
    "Request body must be an object.",
});
  }

  assertAtLeastOneField(
    input,
    [
      "groupId",
      "parentAccountId",
      "accountCode",
      "accountName",
      "shortName",
      "accountType",
      "naturalBalance",
      "postingAllowed",
      "controlAccount",
      "reconciliationRequired",
      "cashAccount",
      "bankAccount",
      "isSystem",
      "status",
    ],
    errors,
  );

  rejectLegacyOpeningBalanceFields(
    input,
    errors,
  );

  const dto: UpdateAccountDto = {
    groupId:
      input.groupId === undefined
        ? undefined
        : requiredString(
            input.groupId,
            "groupId",
            errors,
            {
              maxLength: 128,
            },
          ),

    parentAccountId: optionalString(
      input.parentAccountId,
      "parentAccountId",
      errors,
      {
        maxLength: 128,
      },
    ),

    accountCode:
      input.accountCode === undefined
        ? undefined
        : validateCode(
            requiredString(
              input.accountCode,
              "accountCode",
              errors,
              {
                maxLength: 80,
              },
            ),
            "accountCode",
            errors,
          ),

    accountName:
      input.accountName === undefined
        ? undefined
        : requiredString(
            input.accountName,
            "accountName",
            errors,
            {
              maxLength: 200,
            },
          ),

    shortName: optionalString(
      input.shortName,
      "shortName",
      errors,
      {
        maxLength: 120,
      },
    ),

    accountType: optionalAccountType(
      input.accountType,
      "accountType",
      errors,
    ),

    naturalBalance:
      optionalNaturalBalance(
        input.naturalBalance,
        "naturalBalance",
        errors,
      ),

    postingAllowed: optionalBoolean(
      input.postingAllowed,
      "postingAllowed",
      errors,
    ),

    controlAccount: optionalBoolean(
      input.controlAccount,
      "controlAccount",
      errors,
    ),

    reconciliationRequired:
      optionalBoolean(
        input.reconciliationRequired,
        "reconciliationRequired",
        errors,
      ),

    cashAccount: optionalBoolean(
      input.cashAccount,
      "cashAccount",
      errors,
    ),

    bankAccount: optionalBoolean(
      input.bankAccount,
      "bankAccount",
      errors,
    ),

    isSystem: optionalBoolean(
      input.isSystem,
      "isSystem",
      errors,
    ),

    status: optionalRecordStatus(
      input.status,
      "status",
      errors,
    ),
  };

  validatePartialAccountCombination(
    input,
    errors,
  );

  throwIfErrors(errors);

  return dto;
}