import { Hono } from "hono";
import { SkillAssessmentsService } from "./skillAssessments.service";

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
  const service = new SkillAssessmentsService(
    c.env.DB,
    getAssociationId(c)
  );

  const data = await service.list();

  return c.json({
    success: true,
    data,
  });
});

routes.post("/", async (c) => {
  const body = await c.req.json<any>();

  if (!body.employee_skill_id) {
    return c.json(
      {
        success: false,
        error: "Employee skill is required.",
      },
      400
    );
  }

  if (
    body.assessed_level === undefined ||
    body.assessed_level === null
  ) {
    return c.json(
      {
        success: false,
        error: "Assessed level is required.",
      },
      400
    );
  }

  const service = new SkillAssessmentsService(
    c.env.DB,
    getAssociationId(c)
  );

  const data = await service.create(body);

  return c.json({
    success: true,
    data,
  });
});

routes.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const service = new SkillAssessmentsService(
    c.env.DB,
    getAssociationId(c)
  );

  await service.delete(id);

  return c.json({
    success: true,
    data: { id },
  });
});

export default routes;