import { Hono } from "hono";
import { PayrollRunsService } from "./payrollRuns.service";
import type { PayrollRunInput, PayrollRunStatus } from "./payrollRuns.service";

type AppBindings = {
  DB: D1Database;
};

const payrollRunsRoutes = new Hono<{ Bindings: AppBindings }>();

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

payrollRunsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new PayrollRunsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load payroll runs.",
      },
      400
    );
  }
});

payrollRunsRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayrollRunsService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Payroll run not found.",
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
        error: error.message || "Failed to load payroll run.",
      },
      400
    );
  }
});

payrollRunsRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<PayrollRunInput>();

    const service = new PayrollRunsService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to create payroll run.",
      },
      400
    );
  }
});

payrollRunsRoutes.post("/:id/generate", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayrollRunsService(c.env.DB);
    const data = await service.generate(associationId, id);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to generate payroll run.",
      },
      400
    );
  }
});

payrollRunsRoutes.patch("/:id/status", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<{ status: PayrollRunStatus }>();

    const service = new PayrollRunsService(c.env.DB);
    const data = await service.changeStatus(associationId, id, body.status);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to update payroll run status.",
      },
      400
    );
  }
});

payrollRunsRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayrollRunsService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete payroll run.",
      },
      400
    );
  }
});

export default payrollRunsRoutes;