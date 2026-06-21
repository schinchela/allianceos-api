import { verifyToken } from "../auth/token";

export async function authMiddleware(c: any, next: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return c.json(
      { success: false, error: { message: "Unauthorized" } },
      401
    );
  }

  const token = authHeader.replace("Bearer ", "").trim();

  try {
    const payload = await verifyToken(token, c.env.JWT_SECRET);

    const userId = payload.sub || payload.id || null;
    const email = payload.email || null;
    const userType = payload.userType || payload.user_type || null;
    const associationId =
      payload.associationId ||
      payload.association_id ||
      c.get("associationId") ||
      c.get("tenantId") ||
      c.req.header("x-tenant-id") ||
      null;

    c.set("user", payload);
    c.set("userId", userId);
    c.set("email", email);
    c.set("userType", userType);
    c.set("associationId", associationId);

    await next();
  } catch (err) {
    return c.json(
      { success: false, error: { message: "Invalid or expired token" } },
      401
    );
  }
}