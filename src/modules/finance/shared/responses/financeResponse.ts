import { FinanceConflictError } from "../exceptions/FinanceConflictError";
import { FinanceNotFoundError } from "../exceptions/FinanceNotFoundError";
import { FinanceValidationError } from "../exceptions/FinanceValidationError";

export interface FinanceSuccessResponse<T> {
  success: true;
  data: T;
}

export interface FinanceErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export type FinanceResponse<T> = FinanceSuccessResponse<T> | FinanceErrorResponse;

export function financeOk<T>(data: T, status = 200): Response {
  return Response.json(
    {
      success: true,
      data,
    } satisfies FinanceSuccessResponse<T>,
    { status },
  );
}

export function financeCreated<T>(data: T): Response {
  return financeOk(data, 201);
}

export function financeNoContent(): Response {
  return Response.json(
    {
      success: true,
      data: {
        deleted: true,
      },
    },
    { status: 200 },
  );
}

export function financeFail(
  code: string,
  message: string,
  status: number,
  details?: unknown,
): Response {
  const body: FinanceErrorResponse = {
    success: false,
    error: {
      code,
      message,
      details,
    },
  };

  return Response.json(body, { status });
}

export function financeHandleError(error: unknown): Response {
  if (error instanceof FinanceValidationError) {
    return financeFail(error.code, error.message, 400, error.details);
  }

  if (error instanceof FinanceNotFoundError) {
    return financeFail(error.code, error.message, 404, error.details);
  }

  if (error instanceof FinanceConflictError) {
    return financeFail(error.code, error.message, 409, error.details);
  }

  const message = error instanceof Error ? error.message : "Unexpected finance error.";

  return financeFail("INTERNAL_ERROR", message, 500);
}