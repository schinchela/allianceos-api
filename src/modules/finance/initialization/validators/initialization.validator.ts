import type {
  FinanceInitializationRunType,
  RunFinanceInitializationDto,
} from "../dto/initialization.dto";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateRunType(value: unknown): FinanceInitializationRunType {
  if (
    value === "FULL" ||
    value === "CHART_OF_ACCOUNTS" ||
    value === "VOUCHER_TYPES" ||
    value === "NUMBER_SERIES"
  ) {
    return value;
  }

  throw new FinanceValidationError({
    runType: "Must be FULL, CHART_OF_ACCOUNTS, VOUCHER_TYPES, or NUMBER_SERIES.",
  });
}

export function validateRunFinanceInitializationDto(
  input: unknown,
): RunFinanceInitializationDto {
  if (!isObject(input)) {
    throw new FinanceValidationError({
      body: "Request body must be an object.",
    });
  }

  const seeders =
    Array.isArray(input.seeders) &&
    input.seeders.every((item) => typeof item === "string")
      ? input.seeders.map((item) => item.trim()).filter(Boolean)
      : undefined;

  if (input.seeders !== undefined && seeders === undefined) {
    throw new FinanceValidationError({
      seeders: "Must be an array of strings.",
    });
  }

  if (input.force !== undefined && typeof input.force !== "boolean") {
    throw new FinanceValidationError({
      force: "Must be a boolean.",
    });
  }

  if (input.templateCode !== undefined && typeof input.templateCode !== "string") {
    throw new FinanceValidationError({
      templateCode: "Must be a string.",
    });
  }

  return {
    runType: validateRunType(input.runType ?? "FULL"),
    seeders,
    templateCode:
      typeof input.templateCode === "string" && input.templateCode.trim().length > 0
        ? input.templateCode.trim().toUpperCase()
        : "DEFAULT",
    force: input.force ?? false,
  };
}