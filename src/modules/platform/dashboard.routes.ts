import { Hono } from "hono";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const dashboardRoutes = new Hono<{ Bindings: Bindings }>();

async function countTable(db: D1Database, table: string, where = "1=1") {
  try {
    const row = await db
      .prepare(`SELECT COUNT(*) AS count FROM ${table} WHERE ${where}`)
      .first<any>();

    return Number(row?.count || 0);
  } catch {
    return 0;
  }
}

dashboardRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("platform.dashboard.view"),
  async (c) => {
    const [
      associations,
      users,
      activeSessions,
      auditEvents,
      monitoringEvents,
      databaseDoctorRuns,
      subscriptions,
    ] = await Promise.all([
      countTable(c.env.DB, "associations"),
      countTable(c.env.DB, "users"),
      countTable(c.env.DB, "user_sessions", "is_active = 1"),
      countTable(c.env.DB, "administration_audit_log"),
      countTable(c.env.DB, "system_monitoring_events"),
      countTable(c.env.DB, "database_doctor_runs"),
      countTable(c.env.DB, "association_subscriptions"),
    ]);

   const recentAudit = await c.env.DB
  .prepare(
    `
    SELECT
      id,
      action,
      COALESCE(action_label, action) AS action_label,
      module_key AS module_name,
      entity_type,
      COALESCE(actor_name, 'System') AS action_by_name,
      created_at
    FROM administration_audit_log
    ORDER BY created_at DESC
    LIMIT 8
    `
  )
  .all();

    return c.json({
      success: true,
      data: {
        associations,
        users,
        activeSessions,
        auditEvents,
        monitoringEvents,
        databaseDoctorRuns,
        subscriptions,
        health: monitoringEvents > 0 ? "Review" : "OK",
        activity: recentAudit.results || [],
      },
    });
  }
);

export default dashboardRoutes;