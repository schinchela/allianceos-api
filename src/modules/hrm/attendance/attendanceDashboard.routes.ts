import { Hono } from "hono";
import { AttendanceDashboardService } from "./attendanceDashboard.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const attendanceDashboardRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

function getAssociationId(c: any): string {
  const associationId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!associationId) {
    throw new Error("Association context is required.");
  }

  return associationId;
}

attendanceDashboardRoutes.get("/summary", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const date = c.req.query("date");

    const service = new AttendanceDashboardService(c.env.DB);
    const data = await service.getSummary(associationId, date);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load attendance dashboard.",
      },
      400
    );
  }
});

export default attendanceDashboardRoutes;