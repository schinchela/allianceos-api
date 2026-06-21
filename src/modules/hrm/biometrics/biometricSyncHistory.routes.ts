import { Hono } from "hono";
import { BiometricSyncHistoryService } from "./biometricSyncHistory.service";
import type { BiometricSyncHistoryInput } from "./biometricSyncHistory.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const biometricSyncHistoryRoutes = new Hono<{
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

biometricSyncHistoryRoutes.get("/", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const service = new BiometricSyncHistoryService(c.env.DB);
    const result = await service.list(tenantId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load biometric sync history.",
      },
      400
    );
  }
});

biometricSyncHistoryRoutes.get("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const id = c.req.param("id");

    const service = new BiometricSyncHistoryService(c.env.DB);
    const data = await service.getById(tenantId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Biometric sync history record not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load biometric sync history record.",
      },
      400
    );
  }
});

biometricSyncHistoryRoutes.post("/", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const actorId = getActorId(c);
    const body = await c.req.json<BiometricSyncHistoryInput>();

    const service = new BiometricSyncHistoryService(c.env.DB);
    const data = await service.create(tenantId, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to create biometric sync history.",
      },
      400
    );
  }
});

biometricSyncHistoryRoutes.put("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const actorId = getActorId(c);
    const id = c.req.param("id");
    const body = await c.req.json<BiometricSyncHistoryInput>();

    const service = new BiometricSyncHistoryService(c.env.DB);
    const data = await service.update(tenantId, id, body, actorId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to update biometric sync history.",
      },
      400
    );
  }
});

biometricSyncHistoryRoutes.delete("/:id", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const id = c.req.param("id");

    const service = new BiometricSyncHistoryService(c.env.DB);
    await service.delete(tenantId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete biometric sync history.",
      },
      400
    );
  }
});

export default biometricSyncHistoryRoutes;