export class FinanceNotFoundError extends Error {
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, details?: unknown) {
    super(message);
    this.name = "FinanceNotFoundError";
    this.code = "NOT_FOUND";
    this.details = details;
  }
}