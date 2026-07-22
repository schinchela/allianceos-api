import { FinanceConflictError } from "../exceptions/FinanceConflictError";
import { FinanceNotFoundError } from "../exceptions/FinanceNotFoundError";
import { FinanceValidationError } from "../exceptions/FinanceValidationError";
import { FinanceId, type FinanceIdPrefix } from "../ids/FinanceId";
import { FinanceClock } from "../time/FinanceClock";

export abstract class BaseFinanceService {
  protected now(): string {
    return FinanceClock.nowIso();
  }

  protected today(): string {
    return FinanceClock.todayIso();
  }

  protected createId(prefix: FinanceIdPrefix): string {
    return FinanceId.create(prefix);
  }

  protected notFound(message: string, details?: unknown): never {
    throw new FinanceNotFoundError(message, details);
  }

  protected conflict(message: string, details?: unknown): never {
    throw new FinanceConflictError(message, details);
  }

  protected validation(details: Record<string, string>, message = "Validation failed"): never {
    throw new FinanceValidationError(details, message);
  }

  protected ensure(condition: boolean, message: string, details?: unknown): void {
    if (!condition) {
      throw new FinanceConflictError(message, details);
    }
  }

  protected ensureFound<T>(entity: T | null | undefined, message: string): T {
    if (entity === null || entity === undefined) {
      throw new FinanceNotFoundError(message);
    }

    return entity;
  }

  protected normalizeCode(value: string, maxLength = 80): string {
    return value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9._-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, maxLength);
  }

  protected normalizeTenantCode(value: string): string {
    return value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 60);
  }

  protected optionalString(value: string | null | undefined): string | null {
    if (value === undefined || value === null) {
      return null;
    }

    const trimmed = value.trim();
    return trimmed.length === 0 ? null : trimmed;
  }

  protected requiredString(value: string | null | undefined, fieldName: string): string {
    if (value === undefined || value === null || value.trim().length === 0) {
      throw new FinanceValidationError({
        [fieldName]: "Required.",
      });
    }

    return value.trim();
  }

  protected assertPositiveNumber(value: number, fieldName: string): number {
    if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value) || value < 0) {
      throw new FinanceValidationError({
        [fieldName]: "Must be a positive number.",
      });
    }

    return value;
  }

  protected boolToInt(value: boolean): number {
    return value ? 1 : 0;
  }

  protected intToBool(value: unknown): boolean {
    return Number(value) === 1;
  }
}