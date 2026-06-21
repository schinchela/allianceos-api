import { Hono } from "hono";
import { SalaryStructuresService } from "./salaryStructures.service";
import type { SalaryStructureInput } from "./salaryStructures.service";

type AppBindings = {
  DB: D1Database;
};

const salaryStructuresRoutes = new Hono<{ Bindings: AppBindings }>();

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

salaryStructuresRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new SalaryStructuresService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

salaryStructuresRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new SalaryStructuresService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json({ success: false, error: "Salary structure not found." }, 404);
    }

    return c.json({ success: true, data });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

salaryStructuresRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<SalaryStructureInput>();

    const service = new SalaryStructuresService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({ success: true, data });
  } catch (error: any) {
    const message = error.message || "Failed to create salary structure.";
    return c.json({ success: false, error: message }, message.includes("UNIQUE") ? 409 : 400);
  }
});

salaryStructuresRoutes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<SalaryStructureInput>();

    const service = new SalaryStructuresService(c.env.DB);
    const data = await service.update(associationId, id, body);

    return c.json({ success: true, data });
  } catch (error: any) {
    const message = error.message || "Failed to update salary structure.";
    return c.json({ success: false, error: message }, message.includes("UNIQUE") ? 409 : 400);
  }
});

salaryStructuresRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new SalaryStructuresService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({ success: true });
  } catch (error: any) {
    return c.json({ success: false, error: error.message }, 400);
  }
});

export default salaryStructuresRoutes;