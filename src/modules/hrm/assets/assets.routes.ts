import { Hono } from "hono";
import { AssetsService } from "./assets.service";
import type { AssetInput } from "./assets.service";

type AppBindings = {
  DB: D1Database;
};

const assetsRoutes = new Hono<{ Bindings: AppBindings }>();

function getAssociationId(c: any): string {
  const associationId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!associationId) {
    throw new Error("Association context is required.");
  }

  return associationId;
}

assetsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new AssetsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

assetsRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<AssetInput>();

    const service = new AssetsService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({ success: true, data });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

assetsRoutes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<AssetInput>();

    const service = new AssetsService(c.env.DB);
    const data = await service.update(associationId, id, body);

    return c.json({ success: true, data });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

assetsRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new AssetsService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({ success: true });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

export default assetsRoutes;