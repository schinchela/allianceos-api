import { Hono } from "hono";
import { SalesQuotationService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const salesQuotationRoutes = new Hono<{ Bindings: Bindings }>();

function getRequiredHeader(c: { req: { header(name: string): string | undefined } }, name: string): string {
  const value = c.req.header(name);
  if (!value) {
    throw new Error(`${name} header is required.`);
  }
  return value;
}

salesQuotationRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json();

    const service = new SalesQuotationService(c.env.DB);

    const result = await service.create({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: body.financeTenantId,
      organizationId: body.organizationId,
      financialYearId: body.financialYearId,
      quotationDate: body.quotationDate,
      customerId: body.customerId,
      validUntil: body.validUntil ?? null,
      referenceNumber: body.referenceNumber ?? null,
      narration: body.narration ?? null,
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
        error: error instanceof Error ? error.message : "Failed to create sales quotation.",
      },
      400
    );
  }
});
salesQuotationRoutes.post("/:id/convert-to-order", async (c) => {
  try {
    const service = new SalesQuotationService(c.env.DB);

    const result = await service.convertToOrder({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      quotationId: c.req.param("id"),
      createdBy: c.req.header("x-user-id") ?? null,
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
            : "Failed to convert quotation to sales order.",
      },
      400
    );
  }
});
salesQuotationRoutes.post("/:id/transition", async (c) => {
  try {
    const body = await c.req.json();
    const service = new SalesQuotationService(c.env.DB);

    const quotation = await service.transition({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      quotationId: c.req.param("id"),
      action: body.action,
      updatedBy: c.req.header("x-user-id") ?? null,
    });

    return c.json({
      success: true,
      data: quotation,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to transition quotation.",
      },
      400
    );
  }
});

salesQuotationRoutes.get("/", async (c) => {
  try {
    const service = new SalesQuotationService(c.env.DB);

    const quotations = await service.list({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      limit: Number(c.req.query("limit") ?? 50),
    });

    return c.json({
      success: true,
      data: quotations,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to list sales quotations.",
      },
      400
    );
  }
});

salesQuotationRoutes.get("/:id", async (c) => {
  try {
    const service = new SalesQuotationService(c.env.DB);

    const quotation = await service.findById({
      tenantId: getRequiredHeader(c, "x-tenant-id"),
      financeTenantId: getRequiredHeader(c, "x-finance-tenant-id"),
      organizationId: getRequiredHeader(c, "x-organization-id"),
      quotationId: c.req.param("id"),
    });

    if (!quotation) {
      return c.json(
        {
          success: false,
          error: "Sales quotation not found.",
        },
        404
      );
    }

    return c.json({
      success: true,
      data: quotation,
    });
  } catch (error) {
    return c.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to load sales quotation.",
      },
      400
    );
  }
});