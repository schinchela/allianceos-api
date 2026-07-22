export class FinanceConflictError extends Error {
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = "FinanceConflictError";
    this.code = "CONFLICT";
    this.details = details;
  }
}