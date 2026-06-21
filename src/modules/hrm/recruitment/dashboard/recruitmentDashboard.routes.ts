import { Hono } from "hono";
import { RecruitmentDashboardService } from "./recruitmentDashboard.service";

const routes = new Hono<{ Bindings: { DB: D1Database } }>();

function getAssociationId(c: any) {
  return (
    c.get("tenantId") ||
    c.req.header("x-tenant-id")
  );
}

routes.get("/", async (c) => {
  try {
    const service = new RecruitmentDashboardService(c.env.DB);

    return c.json({
      success: true,
      data: await service.getDashboard(
        getAssociationId(c)
      ),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message,
      },
      400
    );
  }
});

export default routes;