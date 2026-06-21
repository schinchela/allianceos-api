import { Hono } from "hono";
import { ApprovalEngineService } from "./approvalEngine.service";

type Bindings = {
  DB: D1Database;
};

const approvalEngineRoutes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any) {
  return c.get("associationId") || c.get("tenantId") || c.req.header("x-tenant-id");
}

approvalEngineRoutes.get("/requests", async (c) => {
  const service = new ApprovalEngineService(c.env.DB);
  const result = await service.listRequests(associationId(c));

  return c.json({ success: true, data: result.results || [] });
});

approvalEngineRoutes.get("/requests/:id", async (c) => {
  const service = new ApprovalEngineService(c.env.DB);
  const result = await service.getRequest(associationId(c), c.req.param("id"));

  return c.json({ success: true, data: result });
});

approvalEngineRoutes.post("/requests", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ApprovalEngineService(c.env.DB);
    const result = await service.createRequestFromPolicy(associationId(c), body);

    return c.json({ success: true, data: result });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to create approval request.",
        },
      },
      400
    );
  }
});

approvalEngineRoutes.post("/requests/:id/approve", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ApprovalEngineService(c.env.DB);
    const result = await service.approveStep(
      associationId(c),
      c.req.param("id"),
      body
    );

    return c.json({ success: true, data: result });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to approve request.",
        },
      },
      400
    );
  }
});

approvalEngineRoutes.post("/requests/:id/reject", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ApprovalEngineService(c.env.DB);
    const result = await service.rejectStep(
      associationId(c),
      c.req.param("id"),
      body
    );

    return c.json({ success: true, data: result });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: {
          message: error.message || "Failed to reject request.",
        },
      },
      400
    );
  }
});

export default approvalEngineRoutes;