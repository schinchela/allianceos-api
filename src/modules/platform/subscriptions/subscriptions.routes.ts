import { Hono } from "hono";
import { SubscriptionsService } from "./subscriptions.service";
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

function getAssociationId(c: any): string {
  const associationId = c.req.param("associationId");

  if (!associationId) {
    throw new Error("Association ID is required.");
  }

  return associationId;
}

routes.get(
  "/dashboard",
  authMiddleware,
  permissionMiddleware("subscription.view"),
  async (c) => {
    const service = new SubscriptionsService(c.env.DB);
    const data = await service.getDashboard();

    return c.json({
      success: true,
      data,
    });
  }
);

routes.get(
  "/plans",
  authMiddleware,
  permissionMiddleware("subscription.view"),
  async (c) => {
    const service = new SubscriptionsService(c.env.DB);
    const data = await service.listPlans();

    return c.json({
      success: true,
      data,
    });
  }
);

routes.get(
  "/associations/:associationId",
  authMiddleware,
  permissionMiddleware("subscription.view"),
  async (c) => {
    const service = new SubscriptionsService(c.env.DB);

    const data = await service.getSubscription(
      getAssociationId(c)
    );

    return c.json({
      success: true,
      data,
    });
  }
);

routes.put(
  "/associations/:associationId/plan",
  authMiddleware,
  permissionMiddleware("subscription.manage"),
  async (c) => {
    const body = await c.req.json<any>();
    const service = new SubscriptionsService(c.env.DB);

    const associationId = getAssociationId(c);

    const data = await service.assignPlan(
      associationId,
      {
        planId: body.planId,
        planKey: body.planKey,
        status: body.status,
        billingCycle: body.billingCycle,
        amount: body.amount,
        notes: body.notes,
      }
    );

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "SUBSCRIPTIONS",
      moduleName: "Subscriptions",
      entityType: "SUBSCRIPTION",
      entityId: associationId,
      action: "SUBSCRIPTION_PLAN_ASSIGNED",
      newValue: {
        associationId,
        planId: body.planId || null,
        planKey: body.planKey || null,
        status: body.status || null,
        billingCycle: body.billingCycle || null,
        amount: body.amount || null,
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Subscription plan assigned.",
      data,
    });
  }
);

routes.patch(
  "/associations/:associationId/status",
  authMiddleware,
  permissionMiddleware("subscription.manage"),
  async (c) => {
    const body = await c.req.json<any>();
    const service = new SubscriptionsService(c.env.DB);

    const associationId = getAssociationId(c);

    const data = await service.updateStatus(
      associationId,
      {
        status: body.status,
        notes: body.notes,
      }
    );

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "SUBSCRIPTIONS",
      moduleName: "Subscriptions",
      entityType: "SUBSCRIPTION",
      entityId: associationId,
      action: "SUBSCRIPTION_STATUS_CHANGED",
      newValue: {
        associationId,
        status: body.status,
        notes: body.notes || null,
      },
      severity:
        String(body.status || "").toUpperCase() === "ACTIVE"
          ? "INFO"
          : "WARNING",
    });

    return c.json({
      success: true,
      message: "Subscription status updated.",
      data,
    });
  }
);

routes.post(
  "/associations/:associationId/usage",
  authMiddleware,
  permissionMiddleware("subscription.view"),
  async (c) => {
    const service = new SubscriptionsService(c.env.DB);

    const associationId = getAssociationId(c);

    const data = await service.captureUsage(
      associationId
    );

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "SUBSCRIPTIONS",
      moduleName: "Subscriptions",
      entityType: "SUBSCRIPTION_USAGE",
      entityId: associationId,
      action: "SUBSCRIPTION_USAGE_CAPTURED",
      newValue: {
        associationId,
        capturedAt: new Date().toISOString(),
      },
      severity: "INFO",
    });

    return c.json({
      success: true,
      message: "Usage snapshot captured.",
      data,
    });
  }
);

export default routes;