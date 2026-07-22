export class FinanceValidationError extends Error {
  public readonly code: string;
  public readonly details: Record<string, string>;

  constructor(details: Record<string, string>, message = "Validation failed") {
    super(message);
    this.name = "FinanceValidationError";
    this.code = "VALIDATION_ERROR";
    this.details = details;
  }
}