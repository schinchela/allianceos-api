import { Hono } from "hono";
import { PayrollPeriodsService } from "./payrollPeriods.service";
import type {
  PayrollPeriodInput,
  PayrollPeriodStatus,
} from "./payrollPeriods.service";

type AppBindings = {
  DB: D1Database;
};

const payrollPeriodsRoutes = new Hono<{ Bindings: AppBindings }>();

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

payrollPeriodsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new PayrollPeriodsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load payroll periods.",
      },
      400
    );
  }
});

payrollPeriodsRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayrollPeriodsService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Payroll period not found.",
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
        error: error.message || "Failed to load payroll period.",
      },
      400
    );
  }
});

payrollPeriodsRoutes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<PayrollPeriodInput>();

    const service = new PayrollPeriodsService(c.env.DB);
    const data = await service.create(associationId, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    const message = error.message || "Failed to create payroll period.";

    return c.json(
      {
        success: false,
        error: message,
      },
      message.includes("UNIQUE") ? 409 : 400
    );
  }
});

payrollPeriodsRoutes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<PayrollPeriodInput>();

    const service = new PayrollPeriodsService(c.env.DB);
    const data = await service.update(associationId, id, body);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    const message = error.message || "Failed to update payroll period.";

    return c.json(
      {
        success: false,
        error: message,
      },
      message.includes("UNIQUE") ? 409 : 400
    );
  }
});

payrollPeriodsRoutes.patch("/:id/status", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");
    const body = await c.req.json<{ status: PayrollPeriodStatus }>();

    const service = new PayrollPeriodsService(c.env.DB);
    const data = await service.changeStatus(associationId, id, body.status);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to update payroll period status.",
      },
      400
    );
  }
});

payrollPeriodsRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayrollPeriodsService(c.env.DB);
    await service.delete(associationId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete payroll period.",
      },
      400
    );
  }
});

export default payrollPeriodsRoutes;