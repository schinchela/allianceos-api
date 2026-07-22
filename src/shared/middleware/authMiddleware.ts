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
    const payload: any = await verifyToken(token, c.env.JWT_SECRET);

    const userId = payload.sub || payload.id || null;
    const email = payload.email || null;
    const userType = payload.userType || payload.user_type || null;
    const sessionId = payload.sessionId || payload.session_id || null;

    const associationId =
      payload.associationId ||
      payload.association_id ||
      c.get("associationId") ||
      c.get("tenantId") ||
      c.req.header("x-tenant-id") ||
      null;

    if (!userId) {
      return c.json(
        { success: false, error: { message: "Invalid token user" } },
        401
      );
    }

    if (sessionId) {
     const session = (await c.env.DB
  .prepare(
    `
    SELECT
      id,
      user_id,
      is_active,
      expires_at,
      logged_out_at
    FROM user_sessions
    WHERE id = ?
    LIMIT 1
    `
  )
  .bind(sessionId)
  .first()) as any;

      if (!session) {
        return c.json(
          { success: false, error: { message: "Session not found" } },
          401
        );
      }

      if (String(session.user_id) !== String(userId)) {
        return c.json(
          { success: false, error: { message: "Invalid session user" } },
          401
        );
      }

      if (Number(session.is_active || 0) !== 1 || session.logged_out_at) {
        return c.json(
          { success: false, error: { message: "Session has expired" } },
          401
        );
      }

      if (session.expires_at) {
        const expiresAt = new Date(session.expires_at);

        if (!Number.isNaN(expiresAt.getTime()) && expiresAt <= new Date()) {
          await c.env.DB
            .prepare(
              `
              UPDATE user_sessions
              SET
                is_active = 0,
                logged_out_at = CURRENT_TIMESTAMP
              WHERE id = ?
              `
            )
            .bind(sessionId)
            .run();

          return c.json(
            { success: false, error: { message: "Session expired" } },
            401
          );
        }
      }

      await c.env.DB
        .prepare(
          `
          UPDATE user_sessions
          SET last_activity_at = CURRENT_TIMESTAMP
          WHERE id = ?
          `
        )
        .bind(sessionId)
        .run();
    }

    c.set("user", payload);
    c.set("userId", userId);
    c.set("email", email);
    c.set("userType", userType);
    c.set("associationId", associationId);
    c.set("sessionId", sessionId);

    await next();
  } catch (err) {
    return c.json(
      { success: false, error: { message: "Invalid or expired token" } },
      401
    );
  }
}