import { Hono } from "hono";
import { GoodsReceiptService } from "../services/goodsReceipt.service";

type Bindings = {
  DB: D1Database;
};

export const goodsReceiptRoutes = new Hono<{ Bindings: Bindings }>();

function service(c: any) {
  return new GoodsReceiptService(c.env.DB);
}

goodsReceiptRoutes.post("/", async (c) => {
  try {
    const body = await c.req.json();

    const grn = await service(c).create({
      tenantId: c.req.header("x-tenant-id")!,
      financeTenantId: body.financeTenantId,
      organizationId: body.organizationId,
      financialYearId: body.financialYearId,
      grnDate: body.grnDate,
      purchaseOrderId: body.purchaseOrderId,
      createdBy: c.req.header("x-user-id") ?? null,
      lines: body.lines,
    });

    return c.json({ success: true, data: grn });
  } catch (e) {
    return c.json(
      {
        success: false,
        error: e instanceof Error ? e.message : "GRN creation failed",
      },
      400
    );
  }
});

goodsReceiptRoutes.get("/", async (c) => {
  try {
    const data = await service(c).list({
      tenantId: c.req.header("x-tenant-id")!,
      financeTenantId: c.req.header("x-finance-tenant-id")!,
      organizationId: c.req.header("x-organization-id")!,
      limit: Number(c.req.query("limit") ?? 50),
    });

    return c.json({ success: true, data });
  } catch (e) {
    return c.json({ success: false, error: "Failed to list GRNs" }, 400);
  }
});

goodsReceiptRoutes.get("/:id", async (c) => {
  try {
    const grn = await service(c).findById({
      tenantId: c.req.header("x-tenant-id")!,
      financeTenantId: c.req.header("x-finance-tenant-id")!,
      organizationId: c.req.header("x-organization-id")!,
      grnId: c.req.param("id"),
    });

    return c.json({ success: true, data: grn });
  } catch (e) {
    return c.json({ success: false, error: "GRN not found" }, 404);
  }
});

goodsReceiptRoutes.post("/:id/post", async (c) => {
  try {
    const grn = await service(c).post({
      tenantId: c.req.header("x-tenant-id")!,
      financeTenantId: c.req.header("x-finance-tenant-id")!,
      organizationId: c.req.header("x-organization-id")!,
      grnId: c.req.param("id"),
    });

    return c.json({ success: true, data: grn });
  } catch (e) {
    return c.json({ success: false, error: "GRN post failed" }, 400);
  }
});

goodsReceiptRoutes.post("/:id/cancel", async (c) => {
  try {
    const grn = await service(c).cancel({
      tenantId: c.req.header("x-tenant-id")!,
      financeTenantId: c.req.header("x-finance-tenant-id")!,
      organizationId: c.req.header("x-organization-id")!,
      grnId: c.req.param("id"),
    });

    return c.json({ success: true, data: grn });
  } catch (e) {
    return c.json({ success: false, error: "GRN cancel failed" }, 400);
  }
});