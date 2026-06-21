import { Hono } from "hono";
import { PayslipPrintService } from "./payslipPrint.service";

type AppBindings = {
  DB: D1Database;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const payslipPrintRoutes = new Hono<{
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

payslipPrintRoutes.get("/:id/print", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = new PayslipPrintService(c.env.DB);
    const data = await service.getPrintablePayslip(associationId, id);

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load printable payslip.",
      },
      400
    );
  }
});

export default payslipPrintRoutes;