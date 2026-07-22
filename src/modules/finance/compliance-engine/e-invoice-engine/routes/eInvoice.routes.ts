import { Hono } from "hono";

import { EInvoiceService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const eInvoiceRoutes = new Hono<{ Bindings: Bindings }>();

eInvoiceRoutes.get("/providers", async (c) => {
  const service = new EInvoiceService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

eInvoiceRoutes.post("/prepare", async (c) => {
  try {
    const body = await c.req.json();
    const service = new EInvoiceService();

    const result = await service.prepare(body);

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
            : "Failed to prepare e-Invoice.",
      },
      400,
    );
  }
});

eInvoiceRoutes.post("/prepare-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new EInvoiceService();

    const result = await service.prepareDecision(body);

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
            : "Failed to prepare e-Invoice decision.",
      },
      400,
    );
  }
});