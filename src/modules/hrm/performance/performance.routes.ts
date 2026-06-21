import { Hono } from "hono";
import { PerformanceService } from "./performance.service";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || c.get("tenantId") || c.req.header("x-tenant-id") || "default_tenant";
}

function service(c: any) {
  return new PerformanceService(c.env.DB);
}

routes.get("/dashboard", async (c) => {
  const data = await service(c).getDashboard(getAssociationId(c));
  return c.json({ success: true, data });
});

routes.get("/cycles", async (c) => {
  const res = await service(c).listCycles(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/cycles", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createCycle(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/kras", async (c) => {
  const res = await service(c).listKras(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/kras", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createKra(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/kpis", async (c) => {
  const res = await service(c).listKpis(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/kpis", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createKpi(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/employee-goals", async (c) => {
  const res = await service(c).listEmployeeGoals(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/employee-goals", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createEmployeeGoal(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/self-appraisals", async (c) => {
  const res = await service(c).listSelfAppraisals(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/self-appraisals", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createSelfAppraisal(getAssociationId(c), body);
  return c.json({ success: true, data });
});

export default routes;