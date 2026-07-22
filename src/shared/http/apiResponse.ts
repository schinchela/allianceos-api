import type { Context } from "hono";

export function ok<T>(c: Context, data: T) {
  return c.json({
    success: true,
    data,
  });
}

export function created<T>(c: Context, data: T) {
  return c.json(
    {
      success: true,
      data,
    },
    201,
  );
}

export function fail(c: Context, message: string, status = 400) {
  return c.json(
    {
      success: false,
      error: {
        message,
      },
    },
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
    const message =
      error instanceof Error ? error.message : "Request failed.";

    return c.json(
      {
        success: false,
        error: {
          message,
        },
      },
      500,
    );
  }
}