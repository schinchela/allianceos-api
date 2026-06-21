import { Hono } from "hono";
import { CandidatesService } from "./candidates.service";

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
    const associationId = getAssociationId(c);
    const service = new CandidatesService(c.env.DB);

    return c.json({
      success: true,
      data: await service.list(associationId),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/:id/360", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new CandidatesService(c.env.DB);

    return c.json({
      success: true,
      data: await service.getCandidate360(associationId, id),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new CandidatesService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json({ success: false, error: "Candidate not found" }, 404);
    }

    return c.json({ success: true, data });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json();

    const service = new CandidatesService(c.env.DB);

    return c.json({
      success: true,
      data: await service.create(associationId, body),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json();

    const service = new CandidatesService(c.env.DB);

    return c.json({
      success: true,
      data: await service.update(associationId, id, body),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.patch("/:id/status", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<{ status: string }>();

    const service = new CandidatesService(c.env.DB);

    return c.json({
      success: true,
      data: await service.changeStatus(associationId, id, body.status),
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

routes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new CandidatesService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({ success: true });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

export default routes;