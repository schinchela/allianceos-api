import { Hono } from "hono";
import { SalaryComponentsService } from "./salaryComponents.service";
import type { SalaryComponentInput } from "./salaryComponents.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const salaryComponentsRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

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

salaryComponentsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new SalaryComponentsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load salary components.",
      },
      400
    );
  }
});

salaryComponentsRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new SalaryComponentsService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Salary component not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load salary component.",
      },
      400
    );
  }
});

salaryComponentsRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<SalaryComponentInput>();

    const service = new SalaryComponentsService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    const message = error.message || "Failed to create salary component.";

    return c.json(
      {
        success: false,
        error: message,
      },
      message.includes("UNIQUE") ? 409 : 400
    );
  }
});

salaryComponentsRoutes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<SalaryComponentInput>();

    const service = new SalaryComponentsService(c.env.DB);
    const data = await service.update(associationId, id, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    const message = error.message || "Failed to update salary component.";

    return c.json(
      {
        success: false,
        error: message,
      },
      message.includes("UNIQUE") ? 409 : 400
    );
  }
});

salaryComponentsRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new SalaryComponentsService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete salary component.",
      },
      400
    );
  }
});

export default salaryComponentsRoutes;