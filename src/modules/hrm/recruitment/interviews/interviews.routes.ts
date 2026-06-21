import { Hono } from "hono";
import { InterviewsService } from "./interviews.service";

type AppBindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: AppBindings }>();

function getAssociationId(c: any) {
  return c.get("tenantId") || c.req.header("x-tenant-id") || "assoc_utkal_chamber";
}

routes.get("/", async (c) => {
  try {
    const service = new InterviewsService(c.env.DB);
    return c.json({
      success: true,
      data: await service.list(getAssociationId(c)),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.post("/", async (c) => {
  try {
    const service = new InterviewsService(c.env.DB);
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
    const service = new InterviewsService(c.env.DB);
    const body = await c.req.json();
    return c.json({
      success: true,
      data: await service.update(getAssociationId(c), c.req.param("id"), body),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.patch("/:id/status", async (c) => {
  try {
    const service = new InterviewsService(c.env.DB);
    const body = await c.req.json<{ status: string }>();

    return c.json({
      success: true,
      data: await service.changeStatus(
        getAssociationId(c),
        c.req.param("id"),
        body.status
      ),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.delete("/:id", async (c) => {
  try {
    const service = new InterviewsService(c.env.DB);
    await service.delete(getAssociationId(c), c.req.param("id"));
    return c.json({ success: true });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

export default routes;