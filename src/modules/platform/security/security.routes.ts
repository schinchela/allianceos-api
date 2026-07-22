import { Hono } from "hono";
import { authMiddleware } from "../../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../../shared/middleware/permissionMiddleware";
import {
  getAuditActor,
  writeAuditLog,
} from "../../../shared/audit/auditLogger";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getRequiredParam(c: any, key: string): string {
  const value = c.req.param(key);

  if (!value) {
    throw new Error(`${key} is required.`);
  }

  return value;
}

routes.get(
  "/sessions",
  authMiddleware,
  permissionMiddleware("security.sessions.view"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          s.id,
          s.user_id,
          s.association_id,
          s.ip_address,
          s.user_agent,
          s.login_at,
          s.last_activity_at,
          s.expires_at,
          s.is_active,
          s.logged_out_at,
          u.name AS user_name,
          u.email AS user_email,
          u.user_type,
          a.name AS association_name
        FROM user_sessions s
        LEFT JOIN users u
          ON u.id = s.user_id
        LEFT JOIN associations a
          ON a.id = s.association_id
        ORDER BY s.last_activity_at DESC
        LIMIT 250
        `
      )
      .all();

    const rows = result.results || [];

    return c.json({
      success: true,
      data: {
        sessions: rows,
        summary: {
          total: rows.length,
          active: rows.filter((row: any) => Number(row.is_active || 0) === 1)
            .length,
          inactive: rows.filter((row: any) => Number(row.is_active || 0) !== 1)
            .length,
        },
      },
    });
  }
);

routes.post(
  "/sessions/:sessionId/logout",
  authMiddleware,
  permissionMiddleware("security.sessions.manage"),
  async (c) => {
    const sessionId = getRequiredParam(c, "sessionId");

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

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "SECURITY",
      moduleName: "Security",
      entityType: "USER_SESSION",
      entityId: sessionId,
      action: "USER_SESSION_FORCE_LOGOUT",
      newValue: {
        sessionId,
        forcedLogout: true,
      },
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "Session logged out successfully.",
    });
  }
);

routes.post(
  "/users/:userId/logout-all",
  authMiddleware,
  permissionMiddleware("security.sessions.manage"),
  async (c) => {
    const userId = getRequiredParam(c, "userId");

    await c.env.DB
      .prepare(
        `
        UPDATE user_sessions
        SET
          is_active = 0,
          logged_out_at = CURRENT_TIMESTAMP
        WHERE user_id = ?
          AND is_active = 1
        `
      )
      .bind(userId)
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "SECURITY",
      moduleName: "Security",
      entityType: "USER_SESSION",
      entityId: userId,
      action: "USER_ALL_SESSIONS_FORCE_LOGOUT",
      newValue: {
        userId,
        forcedLogoutAll: true,
      },
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "All active sessions for this user were logged out.",
    });
  }
);

export default routes;