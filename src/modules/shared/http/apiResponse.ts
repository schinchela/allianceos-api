import type {
  Context,
} from "hono";

import {
  isHttpError,
  type HttpErrorDetails,
} from "./httpError";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorPayload {
  message: string;
  code?: string;
  details?: HttpErrorDetails;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorPayload;
}

export function ok<T>(
  c: Context,
  data: T,
) {
  const response: ApiSuccessResponse<T> =
    {
      success: true,
      data,
    };

  return c.json(response);
}

export function created<T>(
  c: Context,
  data: T,
) {
  const response: ApiSuccessResponse<T> =
    {
      success: true,
      data,
    };

  return c.json(response, 201);
}

export function fail(
  c: Context,
  message: string,
  status = 400,
  options: {
    code?: string;
    details?: HttpErrorDetails;
  } = {},
) {
  const payload: ApiErrorPayload = {
    message,
  };

  if (options.code) {
    payload.code = options.code;
  }

  if (
    options.details !== undefined
  ) {
    payload.details =
      options.details;
  }

  const response: ApiErrorResponse = {
    success: false,
    error: payload,
  };

  return c.json(
    response,
    status as 400,
  );
}

export async function execute(
  c: Context,
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (isHttpError(error)) {
      return fail(
        c,
        error.message,
        error.status,
        {
          code: error.code,
          details: error.details,
        },
      );
    }

    console.error(
      "Unhandled API request error",
      error,
    );

    return fail(
      c,
      "An unexpected server error occurred.",
      500,
      {
        code:
          "INTERNAL_SERVER_ERROR",
      },
    );
  }
}