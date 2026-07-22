import { Hono } from "hono";
import { SystemMonitoringService } from "./systemMonitoring.service";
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

routes.get(
  "/dashboard",
  authMiddleware,
  permissionMiddleware("system_monitoring.view"),
  async (c) => {
    const service = new SystemMonitoringService(c.env.DB);
    const data = await service.getDashboard();

    return c.json({
      success: true,
      data,
    });
  }
);

routes.post(
  "/run-checks",
  authMiddleware,
  permissionMiddleware("system_monitoring.manage"),
  async (c) => {
    const service = new SystemMonitoringService(c.env.DB);
    const data = await service.runHealthCheck();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "SYSTEM_MONITORING",
      moduleName: "System Monitoring",
      entityType: "SYSTEM_HEALTH_CHECK",
      entityId: null,
      action: "SYSTEM_HEALTH_CHECK_RUN",
      newValue: {
        checkedAt: data?.checkedAt || new Date().toISOString(),
        totalChecks: Array.isArray(data?.results) ? data.results.length : 0,
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "System health checks completed.",
      data,
    });
  }
);

routes.patch(
  "/events/:eventId/resolve",
  authMiddleware,
  permissionMiddleware("system_monitoring.manage"),
  async (c) => {
    const service = new SystemMonitoringService(c.env.DB);

    const eventId = c.req.param("eventId");

    if (!eventId) {
      return c.json(
        {
          success: false,
          error: "Event ID is required",
        },
        400
      );
    }

    const data = await service.resolveEvent(eventId, getUserId(c));

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "SYSTEM_MONITORING",
      moduleName: "System Monitoring",
      entityType: "SYSTEM_MONITORING_EVENT",
      entityId: eventId,
      action: "SYSTEM_MONITORING_EVENT_RESOLVED",
      newValue: {
        eventId,
        resolved: true,
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Monitoring event resolved.",
      data,
    });
  }
);

export default routes;