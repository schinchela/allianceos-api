import { Hono } from "hono";
import { TrainingService } from "./training.service";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return (
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    "default_tenant"
  );
}

function service(c: any) {
  return new TrainingService(c.env.DB);
}

routes.get("/dashboard", async (c) => {
  const data = await service(c).getDashboard(getAssociationId(c));
  return c.json({ success: true, data });
});

routes.get("/programs", async (c) => {
  const res = await service(c).listPrograms(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/programs", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createProgram(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/sessions", async (c) => {
  const res = await service(c).listSessions(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/sessions", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createSession(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/enrollments", async (c) => {
  const res = await service(c).listEnrollments(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/enrollments", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createEnrollment(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/attendance", async (c) => {
  const res = await service(c).listAttendance(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/attendance", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createAttendance(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/feedback", async (c) => {
  const res = await service(c).listFeedback(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/feedback", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createFeedback(getAssociationId(c), body);
  return c.json({ success: true, data });
});

routes.get("/certificates", async (c) => {
  const res = await service(c).listCertificates(getAssociationId(c));
  return c.json({ success: true, data: res.results || [] });
});

routes.post("/certificates", async (c) => {
  const body = await c.req.json();
  const data = await service(c).createCertificate(getAssociationId(c), body);
  return c.json({ success: true, data });
});

export default routes;