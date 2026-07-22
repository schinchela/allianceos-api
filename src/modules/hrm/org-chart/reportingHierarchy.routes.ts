import { Hono } from "hono";
import { ReportingHierarchyService } from "./reportingHierarchy.service";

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
  const service = new ReportingHierarchyService(c.env.DB, getAssociationId(c));
  const data = await service.list();

  return c.json({ success: true, data });
});

routes.get("/manager/:managerId/direct-reports", async (c) => {
  const managerId = c.req.param("managerId");

  const service = new ReportingHierarchyService(c.env.DB, getAssociationId(c));
  const data = await service.directReports(managerId);

  return c.json({ success: true, data });
});

routes.post("/", async (c) => {
  const body = await c.req.json<any>();

  if (!body.employee_id) {
    return c.json({ success: false, error: "Employee is required." }, 400);
  }

  if (!body.manager_id) {
    return c.json({ success: false, error: "Manager is required." }, 400);
  }

  if (body.employee_id === body.manager_id) {
    return c.json(
      { success: false, error: "Employee cannot report to themselves." },
      400
    );
  }

  if (!body.effective_from) {
    return c.json({ success: false, error: "Effective from is required." }, 400);
  }

  const service = new ReportingHierarchyService(c.env.DB, getAssociationId(c));
  const data = await service.create(body);

  return c.json({ success: true, data });
});

routes.delete("/:id", async (c) => {
  const id = c.req.param("id");

  const service = new ReportingHierarchyService(c.env.DB, getAssociationId(c));
  await service.delete(id);

  return c.json({ success: true, data: { id } });
});

routes.get("/employee/:employeeId", async (c) => {
  const employeeId = c.req.param("employeeId");

  const service = new ReportingHierarchyService(
    c.env.DB,
    getAssociationId(c)
  );

  const data = await service.getEmployeeHierarchy(employeeId);

  return c.json({
    success: true,
    data,
  });
});

export default routes;