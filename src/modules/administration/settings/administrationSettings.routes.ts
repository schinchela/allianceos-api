import { Hono } from "hono";
import { AdministrationSettingsService } from "./administrationSettings.service";

type Bindings = {
  DB: D1Database;
};

const administrationSettingsRoutes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any) {
  return c.get("associationId") || c.get("tenantId") || c.req.header("x-tenant-id");
}

administrationSettingsRoutes.get("/", async (c) => {
  const service = new AdministrationSettingsService(c.env.DB);
  const result = await service.list(associationId(c));

  return c.json({ success: true, data: result.results || [] });
});

administrationSettingsRoutes.get("/group/:group", async (c) => {
  const service = new AdministrationSettingsService(c.env.DB);
  const result = await service.listByGroup(
    associationId(c),
    c.req.param("group").toUpperCase()
  );

  return c.json({ success: true, data: result.results || [] });
});

administrationSettingsRoutes.post("/", async (c) => {
  const body = await c.req.json();
  const service = new AdministrationSettingsService(c.env.DB);
  const result = await service.create(associationId(c), body);

  return c.json({ success: true, data: result });
});

administrationSettingsRoutes.put("/:id", async (c) => {
  const body = await c.req.json();
  const service = new AdministrationSettingsService(c.env.DB);
  const result = await service.update(associationId(c), c.req.param("id"), body);

  return c.json({ success: true, data: result });
});

administrationSettingsRoutes.delete("/:id", async (c) => {
  const service = new AdministrationSettingsService(c.env.DB);
  const result = await service.remove(associationId(c), c.req.param("id"));

  return c.json({ success: true, data: result });
});

export default administrationSettingsRoutes;