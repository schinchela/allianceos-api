import { Hono } from "hono";
import { DatabaseDoctorService } from "./databaseDoctor.service";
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

function getAssociationId(c: any): string | null {
  return (
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    null
  );
}

function getUserId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

function getRequiredParam(c: any, key: string): string {
  const value = c.req.param(key);

  if (!value) {
    throw new Error(`${key} is required.`);
  }

  return value;
}

function getRunId(data: any): string | null {
  const run = (data?.run || {}) as any;
  return run.id || data?.id || null;
}

function getRunSummary(data: any, scope: string, associationId?: string | null) {
  const run = (data?.run || {}) as any;

  return {
    scope,
    associationId: associationId || null,
    runId: getRunId(data),
    status: run.status || null,
    totalFindings: run.total_findings || 0,
    totalRepairs: run.total_repairs || 0,
    totalErrors: run.total_errors || 0,
  };
}

routes.get(
  "/runs",
  authMiddleware,
  permissionMiddleware("database_doctor.view"),
  async (c) => {
    const service = new DatabaseDoctorService(c.env.DB);
    const data = await service.listRuns();

    return c.json({
      success: true,
      data,
    });
  }
);

routes.get(
  "/runs/:runId",
  authMiddleware,
  permissionMiddleware("database_doctor.view"),
  async (c) => {
    const service = new DatabaseDoctorService(c.env.DB);

    const data = await service.getRun(getRequiredParam(c, "runId"));

    return c.json({
      success: true,
      data,
    });
  }
);

routes.post(
  "/inspect",
  authMiddleware,
  permissionMiddleware("database_doctor.view"),
  async (c) => {
    const service = new DatabaseDoctorService(c.env.DB);
    const associationId = getAssociationId(c);

    const data = await service.run({
      associationId,
      scope: "ASSOCIATION",
      mode: "INSPECT",
      startedByUserId: getUserId(c),
    });

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "DATABASE_DOCTOR",
      moduleName: "Database Doctor",
      entityType: "DATABASE_DOCTOR_RUN",
      entityId: getRunId(data),
      action: "DATABASE_INSPECTION_RUN",
      newValue: getRunSummary(data, "ASSOCIATION", associationId),
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Database inspection completed.",
      data,
    });
  }
);

routes.post(
  "/repair",
  authMiddleware,
  permissionMiddleware("database_doctor.repair"),
  async (c) => {
    const service = new DatabaseDoctorService(c.env.DB);
    const associationId = getAssociationId(c);

    const data = await service.run({
      associationId,
      scope: "ASSOCIATION",
      mode: "REPAIR",
      startedByUserId: getUserId(c),
    });

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "DATABASE_DOCTOR",
      moduleName: "Database Doctor",
      entityType: "DATABASE_DOCTOR_RUN",
      entityId: getRunId(data),
      action: "DATABASE_REPAIR_RUN",
      newValue: getRunSummary(data, "ASSOCIATION", associationId),
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "Database repair completed.",
      data,
    });
  }
);

routes.post(
  "/platform/inspect",
  authMiddleware,
  permissionMiddleware("database_doctor.view"),
  async (c) => {
    const service = new DatabaseDoctorService(c.env.DB);

    const data = await service.run({
      scope: "PLATFORM",
      mode: "INSPECT",
      startedByUserId: getUserId(c),
    });

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "DATABASE_DOCTOR",
      moduleName: "Database Doctor",
      entityType: "DATABASE_DOCTOR_RUN",
      entityId: getRunId(data),
      action: "PLATFORM_DATABASE_INSPECTION_RUN",
      newValue: getRunSummary(data, "PLATFORM", null),
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Platform inspection completed.",
      data,
    });
  }
);

routes.post(
  "/platform/repair",
  authMiddleware,
  permissionMiddleware("database_doctor.repair"),
  async (c) => {
    const service = new DatabaseDoctorService(c.env.DB);

    const data = await service.run({
      scope: "PLATFORM",
      mode: "REPAIR",
      startedByUserId: getUserId(c),
    });

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "DATABASE_DOCTOR",
      moduleName: "Database Doctor",
      entityType: "DATABASE_DOCTOR_RUN",
      entityId: getRunId(data),
      action: "PLATFORM_DATABASE_REPAIR_RUN",
      newValue: getRunSummary(data, "PLATFORM", null),
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "Platform repair completed.",
      data,
    });
  }
);

export default routes;