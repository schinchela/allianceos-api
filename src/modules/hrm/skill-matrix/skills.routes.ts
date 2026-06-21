import { Hono } from "hono";
import { SkillsService } from "./skills.service";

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

routes.get("/", async (c) => {
  const service = new SkillsService(c.env.DB, getAssociationId(c));
  const data = await service.list();

  return c.json({
    success: true,
    data,
  });
});

routes.post("/", async (c) => {
  const body = await c.req.json<any>();

  if (!body.skill_name) {
    return c.json(
      {
        success: false,
        error: "Skill name is required.",
      },
      400
    );
  }

  const service = new SkillsService(c.env.DB, getAssociationId(c));
  const data = await service.create(body);

  return c.json({
    success: true,
    data,
  });
});

routes.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const service = new SkillsService(c.env.DB, getAssociationId(c));
  await service.delete(id);

  return c.json({
    success: true,
    data: { id },
  });
});

export default routes;