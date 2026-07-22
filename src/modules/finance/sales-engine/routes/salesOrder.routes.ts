import { Hono } from "hono";
import { SalesOrderService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const salesOrderRoutes = new Hono<{ Bindings: Bindings }>();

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

salesOrderRoutes.get("/", async (c) => {
  try {
    const service = new SalesOrderService(c.env.DB);

    const orders = await service.list({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      limit: Number(c.req.query("limit") ?? 50),
    });

    return c.json({
      success: true,
      data: orders,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list sales orders.",
      },
      400
    );
  }
});

salesOrderRoutes.get("/:id", async (c) => {
  try {
    const service = new SalesOrderService(c.env.DB);

    const order = await service.findById({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      salesOrderId: c.req.param("id"),
    });

    if (!order) {
      return c.json(
        {
          success: false,
          error: "Sales order not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: order,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load sales order.",
      },
      400
    );
  }
});

salesOrderRoutes.post("/:id/transition", async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesOrderService(c.env.DB);

    const order = await service.transition({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      salesOrderId: c.req.param("id"),
      action: body.action,
      updatedBy: c.req.header("x-user-id") ?? null,
    });

    return c.json({
      success: true,
      data: order,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to transition sales order.",
      },
      400
    );
  }
});