import { Hono } from "hono";
import { PurchaseOrderService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const purchaseOrderRoutes = new Hono<{ Bindings: Bindings }>();

function getRequiredHeader(
  c: { req: { header(name: string): string | undefined } },
  name: string
): string {
  const value = c.req.header(name);

  if (!value) {
    throw new Error(`${name} header is required.`);
  }

  return value;
}

purchaseOrderRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json();
    const service = new PurchaseOrderService(c.env.DB);

    const result = await service.create({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: body.financeTenantId,
      organizationId: body.organizationId,
      financialYearId: body.financialYearId,
      purchaseOrderDate: body.purchaseOrderDate,
      vendorId: body.vendorId,
      createdBy: c.req.header("x-user-id") ?? null,
      lines: body.lines ?? [],
    });

    return c.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to create purchase order.",
      },
      400
    );
  }
});

purchaseOrderRoutes.get("/", async (c) => {
  try {
    const service = new PurchaseOrderService(c.env.DB);

    const purchaseOrders = await service.list({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      limit: Number(c.req.query("limit") ?? 50),
    });

    return c.json({
      success: true,
      data: purchaseOrders,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list purchase orders.",
      },
      400
    );
  }
});

purchaseOrderRoutes.get("/:id", async (c) => {
  try {
    const service = new PurchaseOrderService(c.env.DB);

    const purchaseOrder = await service.findById({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      purchaseOrderId: c.req.param("id"),
    });

    if (!purchaseOrder) {
      return c.json(
        {
          success: false,
          error: "Purchase order not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: purchaseOrder,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load purchase order.",
      },
      400
    );
  }
});

purchaseOrderRoutes.post("/:id/transition", async (c) => {
  try {
    const body = await c.req.json();
    const service = new PurchaseOrderService(c.env.DB);

    const purchaseOrder = await service.transition({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      purchaseOrderId: c.req.param("id"),
      action: body.action,
    });

    return c.json({
      success: true,
      data: purchaseOrder,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to transition purchase order.",
      },
      400
    );
  }
});