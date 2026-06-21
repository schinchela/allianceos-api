import { Hono } from "hono";
import { AuditService } from "./audit.service";

type Bindings = {
  DB: D1Database;
};

const auditRoutes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any) {
  return c.get("associationId") || c.get("tenantId") || c.req.header("x-tenant-id");
}

auditRoutes.get("/", async (c) => {
  const service = new AuditService(c.env.DB);
  const result = await service.list(associationId(c));

  return c.json({ success: true, data: result.results || [] });
});

auditRoutes.get("/summary", async (c) => {
  const service = new AuditService(c.env.DB);
  const result = await service.summary(associationId(c));

  return c.json({ success: true, data: result });
});

auditRoutes.get("/entity/:moduleKey/:entityType/:entityId", async (c) => {
  const service = new AuditService(c.env.DB);

  const result = await service.listByEntity(
    associationId(c),
    c.req.param("moduleKey"),
    c.req.param("entityType"),
    c.req.param("entityId")
  );

  return c.json({ success: true, data: result.results || [] });
});

auditRoutes.get("/:id", async (c) => {
  const service = new AuditService(c.env.DB);
  const result = await service.getById(associationId(c), c.req.param("id"));

  return c.json({ success: true, data: result });
});

auditRoutes.post("/", async (c) => {
  const body = await c.req.json();
  const service = new AuditService(c.env.DB);
  const result = await service.create(associationId(c), body);

  return c.json({ success: true, data: result });
});

export default auditRoutes;