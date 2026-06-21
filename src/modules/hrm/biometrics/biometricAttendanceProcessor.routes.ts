import { Hono } from "hono";
import { BiometricAttendanceProcessorService } from "./biometricAttendanceProcessor.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const biometricAttendanceProcessorRoutes = new Hono<{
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

biometricAttendanceProcessorRoutes.post("/process", async (c) => {
  try {
    const tenantId = getTenantId(c);
    const service = new BiometricAttendanceProcessorService(c.env.DB);
    const result = await service.processPendingLogs(tenantId);

    return c.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to process biometric logs.",
      },
      400
    );
  }
});

export default biometricAttendanceProcessorRoutes;