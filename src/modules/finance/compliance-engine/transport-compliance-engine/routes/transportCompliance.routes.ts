import { Hono } from "hono";

import { TransportComplianceService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const transportComplianceRoutes = new Hono<{ Bindings: Bindings }>();

transportComplianceRoutes.get("/providers", async (c) => {
  const service = new TransportComplianceService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

transportComplianceRoutes.post("/prepare", async (c) => {
  try {
    const body = await c.req.json();
    const service = new TransportComplianceService();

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
            : "Failed to prepare transport compliance.",
      },
      400,
    );
  }
});

transportComplianceRoutes.post("/prepare-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new TransportComplianceService();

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
            : "Failed to prepare transport compliance decision.",
      },
      400,
    );
  }
});