import { Hono } from "hono";
import { EmployeeSkillsService } from "./employeeSkills.service";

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
  const employeeId = c.req.query("employeeId");

  const service = new EmployeeSkillsService(c.env.DB, getAssociationId(c));
  const data = await service.list(employeeId);

  return c.json({
    success: true,
    data,
  });
});

routes.post("/", async (c) => {
  const body = await c.req.json<any>();

  if (!body.employee_id) {
    return c.json(
      {
        success: false,
        error: "Employee is required.",
      },
      400
    );
  }

  if (!body.skill_id) {
    return c.json(
      {
        success: false,
        error: "Skill is required.",
      },
      400
    );
  }

  const service = new EmployeeSkillsService(c.env.DB, getAssociationId(c));
  const data = await service.create(body);

  return c.json({
    success: true,
    data,
  });
});

routes.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const service = new EmployeeSkillsService(c.env.DB, getAssociationId(c));
  await service.delete(id);

  return c.json({
    success: true,
    data: { id },
  });
});

export default routes;