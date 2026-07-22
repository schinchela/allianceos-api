import type { Context } from "hono";

export interface RequestContext {
  tenantId: string;
  userId: string | null;
  now: string;
}

export function getRequestContext(c: Context): RequestContext {
  const tenantId =
    c.req.header("x-tenant-id") ||
    c.get("tenantId") ||
    "";

  if (!tenantId) {
    throw new Error("Tenant context is required.");
  }

  const userId =
    c.req.header("x-user-id") ||
    c.get("userId") ||
    null;

  return {
    tenantId,
    userId,
    now: new Date().toISOString(),
  };
}