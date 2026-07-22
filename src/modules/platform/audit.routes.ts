import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const auditRoutes = new Hono<{ Bindings: Bindings }>();

auditRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("audit.view"),
  async (c) => {
    const logs: any[] = [];

    await loadPlatformAuditLogs(c.env.DB, logs);
    await loadAdministrationAuditLogs(c.env.DB, logs);
    await loadDatabaseDoctorEvents(c.env.DB, logs);
    await loadAccessMatrixEvents(c.env.DB, logs);

    logs.sort((a, b) => {
      const aTime = new Date(a.created_at || 0).getTime();
      const bTime = new Date(b.created_at || 0).getTime();
      return bTime - aTime;
    });

    const limitedLogs = logs.slice(0, 250);

    const summary = {
      totalEvents: limitedLogs.length,
      platformEvents: limitedLogs.filter((x) => x.source === "PLATFORM").length,
      administrationEvents: limitedLogs.filter((x) => x.source === "ADMINISTRATION").length,
      databaseEvents: limitedLogs.filter((x) => x.source === "DATABASE_DOCTOR").length,
      accessEvents: limitedLogs.filter((x) => x.source === "ACCESS_MATRIX").length,
      associationEvents: limitedLogs.filter((x) => x.association_id).length,
      securityEvents: limitedLogs.filter((x) =>
        ["LOGIN", "FAILED_LOGIN", "PASSWORD_RESET", "MFA"].some((key) =>
          String(x.action || "").toUpperCase().includes(key)
        )
      ).length,
    };

    return c.json(
      ok({
        logs: limitedLogs,
        summary,
        categories: [
          "ALL",
          "PLATFORM",
          "ADMINISTRATION",
          "DATABASE_DOCTOR",
          "ACCESS_MATRIX",
          "SECURITY",
        ],
      })
    );
  }
);

async function loadPlatformAuditLogs(db: D1Database, logs: any[]) {
  try {
    const result = await db
      .prepare(
        `
        SELECT
          id,
          association_id,
          actor_user_id,
          action,
          entity_type,
          entity_id,
          old_values_json,
          new_values_json,
          ip_address,
          created_at
        FROM audit_logs
        ORDER BY created_at DESC
        LIMIT 150
        `
      )
      .all();

    for (const row of result.results || []) {
      logs.push({
        ...(row as any),
        source: "PLATFORM",
        title: (row as any).action,
        description: `${(row as any).entity_type || "Platform"} ${
          (row as any).entity_id || ""
        }`,
      });
    }
  } catch {
    // audit_logs table may not exist in older databases.
  }
}

async function loadAdministrationAuditLogs(db: D1Database, logs: any[]) {
  try {
    const result = await db
      .prepare(
        `
        SELECT
          id,
          association_id,
          actor_user_id,
          action,
          module_key,
          module_name,
          entity_type,
          entity_id,
          remarks,
          created_at
        FROM administration_audit_log
        ORDER BY created_at DESC
        LIMIT 150
        `
      )
      .all();

    for (const row of result.results || []) {
      logs.push({
        ...(row as any),
        source: "ADMINISTRATION",
        title: (row as any).action,
        description:
          (row as any).remarks ||
          `${(row as any).module_name || (row as any).module_key || "Administration"} event`,
      });
    }
  } catch {
    // administration_audit_log table may not exist in older databases.
  }
}

async function loadDatabaseDoctorEvents(db: D1Database, logs: any[]) {
  try {
    const result = await db
      .prepare(
        `
        SELECT
          id,
          association_id,
          database_scope,
          database_name,
          run_type,
          status,
          total_findings,
          total_repairs,
          total_errors,
          summary,
          started_by_user_id,
          started_at,
          completed_at
        FROM database_doctor_runs
        ORDER BY started_at DESC
        LIMIT 100
        `
      )
      .all();

    for (const row of result.results || []) {
      logs.push({
        id: (row as any).id,
        association_id: (row as any).association_id,
        actor_user_id: (row as any).started_by_user_id,
        action: `DATABASE_DOCTOR_${(row as any).run_type || "RUN"}`,
        entity_type: "DATABASE_DOCTOR",
        entity_id: (row as any).id,
        source: "DATABASE_DOCTOR",
        title: `Database Doctor ${(row as any).run_type || "Run"}`,
        description:
          (row as any).summary ||
          `Status ${(row as any).status}, findings ${
            (row as any).total_findings || 0
          }, repairs ${(row as any).total_repairs || 0}`,
        created_at: (row as any).started_at,
      });
    }
  } catch {
    // database_doctor_runs table may not exist yet.
  }
}

async function loadAccessMatrixEvents(db: D1Database, logs: any[]) {
  await loadAccessTable(db, logs, {
    table: "user_module_access",
    action: "MODULE_ACCESS_GRANTED",
    objectKey: "module_key",
  });

  await loadAccessTable(db, logs, {
    table: "user_governance_access",
    action: "GOVERNANCE_ACCESS_GRANTED",
    objectKey: "governance_domain",
  });

  await loadAccessTable(db, logs, {
    table: "user_admin_function_access",
    action: "ADMIN_FUNCTION_ACCESS_GRANTED",
    objectKey: "function_key",
  });
}

async function loadAccessTable(
  db: D1Database,
  logs: any[],
  config: {
    table: string;
    action: string;
    objectKey: string;
  }
) {
  try {
    const result = await db
      .prepare(
        `
        SELECT *
        FROM ${config.table}
        ORDER BY granted_at DESC
        LIMIT 50
        `
      )
      .all();

    for (const row of result.results || []) {
      const item = row as any;

      logs.push({
        id: item.id,
        association_id: item.association_id,
        actor_user_id: item.granted_by_user_id,
        action: config.action,
        entity_type: config.table,
        entity_id: item.user_id,
        source: "ACCESS_MATRIX",
        title: config.action,
        description: `${config.objectKey}: ${item[config.objectKey]} granted to user ${item.user_id}`,
        created_at: item.granted_at || item.created_at,
      });
    }
  } catch {
    // Access table may not exist in older databases.
  }
}

export default auditRoutes;