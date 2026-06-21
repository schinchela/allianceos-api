import { Hono } from "hono";
import { DelegationService } from "./delegation.service";

type Bindings = {
  DB: D1Database;
};

const delegationRoutes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any) {
  return c.get("associationId") || c.get("tenantId") || c.req.header("x-tenant-id");
}

delegationRoutes.get("/policies", async (c) => {
  const service = new DelegationService(c.env.DB);
  const result = await service.listPolicies(associationId(c));

  return c.json({ success: true, data: result.results || [] });
});

delegationRoutes.get("/policies/:id", async (c) => {
  const service = new DelegationService(c.env.DB);
  const result = await service.getPolicy(associationId(c), c.req.param("id"));

  return c.json({ success: true, data: result });
});

delegationRoutes.post("/policies", async (c) => {
  const body = await c.req.json();
  const service = new DelegationService(c.env.DB);
  const result = await service.createPolicy(associationId(c), body);

  return c.json({ success: true, data: result });
});

delegationRoutes.put("/policies/:id", async (c) => {
  const body = await c.req.json();
  const service = new DelegationService(c.env.DB);
  const result = await service.updatePolicy(
    associationId(c),
    c.req.param("id"),
    body
  );

  return c.json({ success: true, data: result });
});

delegationRoutes.delete("/policies/:id", async (c) => {
  const service = new DelegationService(c.env.DB);
  const result = await service.deletePolicy(
    associationId(c),
    c.req.param("id")
  );

  return c.json({ success: true, data: result });
});

delegationRoutes.post("/policies/:id/steps", async (c) => {
  const body = await c.req.json();
  const service = new DelegationService(c.env.DB);
  const result = await service.addStep(
    associationId(c),
    c.req.param("id"),
    body
  );

  return c.json({ success: true, data: result });
});

delegationRoutes.put("/policies/:id/steps/:stepId", async (c) => {
  const body = await c.req.json();
  const service = new DelegationService(c.env.DB);
  const result = await service.updateStep(
    associationId(c),
    c.req.param("id"),
    c.req.param("stepId"),
    body
  );

  return c.json({ success: true, data: result });
});

delegationRoutes.delete("/policies/:id/steps/:stepId", async (c) => {
  const service = new DelegationService(c.env.DB);
  const result = await service.deleteStep(
    associationId(c),
    c.req.param("id"),
    c.req.param("stepId")
  );

  return c.json({ success: true, data: result });
});

export default delegationRoutes;