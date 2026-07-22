import { Hono } from "hono";

import { RateDeterminationService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const rateDeterminationRoutes = new Hono<{ Bindings: Bindings }>();

rateDeterminationRoutes.get("/providers", async (c) => {
  const service = new RateDeterminationService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

rateDeterminationRoutes.post("/determine", async (c) => {
  try {
    const body = await c.req.json();
    const service = new RateDeterminationService();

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
            : "Failed to determine rate.",
      },
      400,
    );
  }
});

rateDeterminationRoutes.post("/determine-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new RateDeterminationService();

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
            : "Failed to determine rate decision.",
      },
      400,
    );
  }
});