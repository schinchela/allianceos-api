import { Hono } from "hono";

import { ValuationService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const valuationRoutes = new Hono<{ Bindings: Bindings }>();

valuationRoutes.get("/providers", async (c) => {
  const service = new ValuationService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

valuationRoutes.post("/determine", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ValuationService();

    const result = await service.determine(body);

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
            : "Failed to determine valuation.",
      },
      400,
    );
  }
});

valuationRoutes.post("/determine-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ValuationService();

    const result = await service.determineDecision(body);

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
            : "Failed to determine valuation decision.",
      },
      400,
    );
  }
});