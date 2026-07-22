import { Hono } from "hono";
import { TenantMigrationService } from "./tenantMigration.service";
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

function getUserId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

function getRequiredAssociationId(c: any): string {
  const associationId = c.req.param("associationId");

  if (!associationId) {
    throw new Error("Association ID is required.");
  }

  return associationId;
}

function getEntityId(data: any, fallback: string): string {
  return (
    data?.repairHistoryId ||
    data?.id ||
    data?.result?.run?.id ||
    data?.run?.id ||
    fallback
  );
}

routes.get(
  "/dashboard",
  authMiddleware,
  permissionMiddleware("tenant_migration.view"),
  async (c) => {
    const service = new TenantMigrationService(c.env.DB);
    const data = await service.getDashboard();

    return c.json({
      success: true,
      data,
    });
  }
);

routes.get(
  "/tenants/:associationId",
  authMiddleware,
  permissionMiddleware("tenant_migration.view"),
  async (c) => {
    const service = new TenantMigrationService(c.env.DB);

    const data = await service.getTenantReport(getRequiredAssociationId(c));

    return c.json({
      success: true,
      data,
    });
  }
);

routes.post(
  "/tenants/:associationId/inspect",
  authMiddleware,
  permissionMiddleware("tenant_migration.view"),
  async (c) => {
    const service = new TenantMigrationService(c.env.DB);
    const associationId = getRequiredAssociationId(c);

    const data = await service.inspectTenant(associationId, getUserId(c));

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "TENANT_MIGRATION",
      moduleName: "Tenant Migration",
      entityType: "TENANT",
      entityId: getEntityId(data, associationId),
      action: "TENANT_INSPECTION_RUN",
      newValue: {
        associationId,
        runId: getEntityId(data, associationId),
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Tenant inspection completed.",
      data,
    });
  }
);

routes.post(
  "/tenants/:associationId/repair",
  authMiddleware,
  permissionMiddleware("tenant_migration.repair"),
  async (c) => {
    const service = new TenantMigrationService(c.env.DB);
    const associationId = getRequiredAssociationId(c);

    const data = await service.repairTenant(associationId, getUserId(c));

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "TENANT_MIGRATION",
      moduleName: "Tenant Migration",
      entityType: "TENANT",
      entityId: getEntityId(data, associationId),
      action: "TENANT_REPAIR_RUN",
      newValue: {
        associationId,
        repairId: getEntityId(data, associationId),
      },
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "Tenant repair completed.",
      data,
    });
  }
);

routes.post(
  "/tenants/:associationId/verify",
  authMiddleware,
  permissionMiddleware("tenant_migration.view"),
  async (c) => {
    const service = new TenantMigrationService(c.env.DB);
    const associationId = getRequiredAssociationId(c);

    const data = await service.verifyTenant(associationId, getUserId(c));

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "TENANT_MIGRATION",
      moduleName: "Tenant Migration",
      entityType: "TENANT",
      entityId: getEntityId(data, associationId),
      action: "TENANT_VERIFICATION_RUN",
      newValue: {
        associationId,
        verifiedAt: data?.verifiedAt || null,
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Tenant verification completed.",
      data,
    });
  }
);

routes.post(
  "/tenants/:associationId/snapshot",
  authMiddleware,
  permissionMiddleware("tenant_migration.view"),
  async (c) => {
    const service = new TenantMigrationService(c.env.DB);
    const associationId = getRequiredAssociationId(c);

    const data = await service.captureSnapshot({
      associationId,
      capturedByUserId: getUserId(c),
      source: "MANUAL",
    });

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "TENANT_MIGRATION",
      moduleName: "Tenant Migration",
      entityType: "TENANT_SCHEMA_SNAPSHOT",
      entityId: getEntityId(data, associationId),
      action: "TENANT_SCHEMA_SNAPSHOT_CAPTURED",
      newValue: {
        associationId,
        snapshotId: data?.id || null,
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Tenant schema snapshot captured.",
      data,
    });
  }
);

export default routes;