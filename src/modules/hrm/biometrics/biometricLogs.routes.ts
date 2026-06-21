import { Hono } from "hono";
import { BiometricLogsService } from "./biometricLogs.service";
import type { BiometricLogInput } from "./biometricLogs.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const biometricLogsRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

function getTenantId(c: any): string {
  const tenantId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!tenantId) {
    throw new Error("Tenant context is required.");
  }

  return tenantId;
}

function getActorId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

biometricLogsRoutes.get("/", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const service = new BiometricLogsService(c.env.DB);
    const result = await service.list(tenantId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load biometric logs.",
      },
      400
    );
  }
});

biometricLogsRoutes.post("/", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<BiometricLogInput>();

    const service = new BiometricLogsService(c.env.DB);
    const data = await service.create(tenantId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to create biometric log.",
      },
      400
    );
  }
});

biometricLogsRoutes.delete("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const id = c.req.param("id");

    const service = new BiometricLogsService(c.env.DB);
    await service.delete(tenantId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete biometric log.",
      },
      400
    );
  }
});

export default biometricLogsRoutes;