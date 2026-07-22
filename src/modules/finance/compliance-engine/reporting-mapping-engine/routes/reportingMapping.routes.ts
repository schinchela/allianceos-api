import { Hono } from "hono";

import { ReportingMappingService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const reportingMappingRoutes = new Hono<{ Bindings: Bindings }>();

reportingMappingRoutes.get("/providers", async (c) => {
  const service = new ReportingMappingService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

reportingMappingRoutes.post("/determine", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ReportingMappingService();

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
            : "Failed to determine reporting mapping.",
      },
      400,
    );
  }
});

reportingMappingRoutes.post("/determine-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ReportingMappingService();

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
            : "Failed to determine reporting mapping decision.",
      },
      400,
    );
  }
});