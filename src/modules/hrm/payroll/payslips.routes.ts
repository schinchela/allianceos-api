import { Hono } from "hono";
import { PayslipsService } from "./payslips.service";

type AppBindings = {
  DB: D1Database;
};

const payslipsRoutes = new Hono<{ Bindings: AppBindings }>();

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

payslipsRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new PayslipsService(c.env.DB);
    const result = await service.list(associationId);

    return c.json({
      success: true,
      data: result.results || [],
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load payslips.",
      },
      400
    );
  }
});

payslipsRoutes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayslipsService(c.env.DB);
    const data = await service.getById(associationId, id);

    if (!data) {
      return c.json(
        {
          success: false,
          error: "Payslip not found.",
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
        error: error.message || "Failed to load payslip.",
      },
      400
    );
  }
});

payslipsRoutes.post("/from-run/:runId", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const runId = c.req.param("runId");

    const service = new PayslipsService(c.env.DB);
    const data = await service.createForRun(associationId, runId);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to create payslips.",
      },
      400
    );
  }
});

payslipsRoutes.post("/:id/email", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayslipsService(c.env.DB);
    const data = await service.markEmailed(associationId, id);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to mark payslip as emailed.",
      },
      400
    );
  }
});

payslipsRoutes.post("/:id/download", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayslipsService(c.env.DB);
    const data = await service.markDownloaded(associationId, id);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to mark payslip as downloaded.",
      },
      400
    );
  }
});

payslipsRoutes.post("/:id/void", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayslipsService(c.env.DB);
    const data = await service.voidPayslip(associationId, id);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to void payslip.",
      },
      400
    );
  }
});

export default payslipsRoutes;