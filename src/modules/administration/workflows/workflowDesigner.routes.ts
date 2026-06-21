import { Hono } from "hono";
import { WorkflowDesignerService } from "./workflowDesigner.service";

type AppBindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: AppBindings }>();

function getAssociationId(c: any) {
  return (
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    "assoc_utkal_chamber"
  );
}

routes.get("/", async (c) => {
  try {
    const service = new WorkflowDesignerService(c.env.DB);

    return c.json({
      success: true,
      data: await service.list(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/users/list", async (c) => {
  try {
    const associationId = getAssociationId(c);

    const result = await c.env.DB
      .prepare(`
        SELECT
          id,
          name,
          email,
          user_type,
          status
        FROM users
        WHERE status = 'ACTIVE'
        AND (
          association_id = ?
          OR association_id IS NULL
        )
        ORDER BY name ASC
      `)
      .bind(associationId)
      .all();

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/:id", async (c) => {
  try {
    const service = new WorkflowDesignerService(c.env.DB);

    return c.json({
      success: true,
      data: await service.getById(getAssociationId(c), c.req.param("id")),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.post("/", async (c) => {
  try {
    const service = new WorkflowDesignerService(c.env.DB);
    const body = await c.req.json();

    return c.json({
      success: true,
      data: await service.create(getAssociationId(c), body),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.put("/:id", async (c) => {
  try {
    const service = new WorkflowDesignerService(c.env.DB);
    const body = await c.req.json();

    return c.json({
      success: true,
      data: await service.update(
        getAssociationId(c),
        c.req.param("id"),
        body
      ),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.delete("/:id", async (c) => {
  try {
    const service = new WorkflowDesignerService(c.env.DB);

    await service.delete(getAssociationId(c), c.req.param("id"));

    return c.json({ success: true });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

export default routes;