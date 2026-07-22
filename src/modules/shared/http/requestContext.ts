import type {
  Context,
} from "hono";

import {
  BadRequestError,
} from "./httpError";

export interface RequestContext {
  tenantId: string;
  userId: string | null;
  now: string;
}

function normalizeHeaderValue(
  value: unknown,
): string {
  return typeof value === "string"
    ? value.trim()
    : "";
}

export function getRequestContext(
  c: Context,
): RequestContext {
  const tenantId =
    normalizeHeaderValue(
      c.req.header("x-tenant-id"),
    ) ||
    normalizeHeaderValue(
      c.get("tenantId"),
    );

  if (!tenantId) {
    throw new BadRequestError(
      "Tenant context is required.",
      {
        code:
          "TENANT_CONTEXT_REQUIRED",
      },
    );
  }

  const userId =
    normalizeHeaderValue(
      c.req.header("x-user-id"),
    ) ||
    normalizeHeaderValue(
      c.get("userId"),
    ) ||
    null;

  return {
    tenantId,
    userId,
    now: new Date().toISOString(),
  };
}