import { Hono } from "hono";
import { RecruitmentReportsService } from "./recruitmentReports.service";

type AppBindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: AppBindings }>();

function getAssociationId(c: any) {
  return c.get("tenantId") || c.req.header("x-tenant-id") || "assoc_utkal_chamber";
}

routes.get("/dashboard", async (c) => {
  try {
    const service = new RecruitmentReportsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.dashboard(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/applications-by-job", async (c) => {
  try {
    const service = new RecruitmentReportsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.applicationsByJob(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/applications-by-month", async (c) => {
  try {
    const service = new RecruitmentReportsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.applicationsByMonth(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/interview-funnel", async (c) => {
  try {
    const service = new RecruitmentReportsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.interviewFunnel(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/offer-funnel", async (c) => {
  try {
    const service = new RecruitmentReportsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.offerFunnel(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/hiring-conversion", async (c) => {
  try {
    const service = new RecruitmentReportsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.hiringConversion(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

export default routes;