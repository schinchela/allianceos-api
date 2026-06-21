export function getAssociationId(c: any): string {
  const associationId =
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id");

  if (!associationId) {
    throw new Error("Association context is required.");
  }

  return associationId;
}

export function getActorId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}