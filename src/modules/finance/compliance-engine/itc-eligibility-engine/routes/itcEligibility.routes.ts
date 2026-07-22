import { Hono } from "hono";

import { ItcEligibilityService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const itcEligibilityRoutes = new Hono<{ Bindings: Bindings }>();

itcEligibilityRoutes.get("/providers", async (c) => {
  const service = new ItcEligibilityService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

itcEligibilityRoutes.post("/determine", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ItcEligibilityService();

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
            : "Failed to determine ITC eligibility.",
      },
      400,
    );
  }
});

itcEligibilityRoutes.post("/determine-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new ItcEligibilityService();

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
            : "Failed to determine ITC eligibility decision.",
      },
      400,
    );
  }
});