import { Hono } from "hono";
import { SalesDeliveryService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const salesDeliveryRoutes = new Hono<{ Bindings: Bindings }>();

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

salesDeliveryRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesDeliveryService(c.env.DB);

    const delivery = await service.create({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: body.financeTenantId,
      organizationId: body.organizationId,
      financialYearId: body.financialYearId,
      salesOrderId: body.salesOrderId,
      deliveryDate: body.deliveryDate,
      createdBy: c.req.header("x-user-id") ?? null,
      lines: body.lines ?? [],
    });

    return c.json({
      success: true,
      data: delivery,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to create sales delivery.",
      },
      400
    );
  }
});

salesDeliveryRoutes.get("/", async (c) => {
  try {
    const service = new SalesDeliveryService(c.env.DB);

    const deliveries = await service.list({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      limit: Number(c.req.query("limit") ?? 50),
    });

    return c.json({
      success: true,
      data: deliveries,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to list sales deliveries.",
      },
      400
    );
  }
});

salesDeliveryRoutes.get("/:id", async (c) => {
  try {
    const service = new SalesDeliveryService(c.env.DB);

    const delivery = await service.findById({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      deliveryId: c.req.param("id"),
    });

    if (!delivery) {
      return c.json(
        {
          success: false,
          error: "Sales delivery not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: delivery,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to load sales delivery.",
      },
      400
    );
  }
});

salesDeliveryRoutes.post("/:id/transition", async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesDeliveryService(c.env.DB);

    const delivery = await service.transition({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      deliveryId: c.req.param("id"),
      action: body.action,
      updatedBy: c.req.header("x-user-id") ?? null,
    });

    return c.json({
      success: true,
      data: delivery,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to transition sales delivery.",
      },
      400
    );
  }
});