import { Hono } from "hono";

import { PlaceOfSupplyService } from "../services";

import { PlaceOfSupplyCoverageService } from "../services";

type Bindings = {
  DB: D1Database;
};

export const placeOfSupplyRoutes = new Hono<{ Bindings: Bindings }>();

placeOfSupplyRoutes.get("/providers", async (c) => {
  const service = new PlaceOfSupplyService();

  return c.json({
    success: true,
    data: service.listProviders(),
  });
});

placeOfSupplyRoutes.post("/determine", async (c) => {
  try {
    const body = await c.req.json();
    const service = new PlaceOfSupplyService();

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
            : "Failed to determine place of supply.",
      },
      400,
    );
  }
});

placeOfSupplyRoutes.post("/determine-decision", async (c) => {
  try {
    const body = await c.req.json();
    const service = new PlaceOfSupplyService();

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
            : "Failed to determine place of supply decision.",
      },
      400,
    );
  }
});

placeOfSupplyRoutes.get("/coverage/goods", async (c) => {
  const service = new PlaceOfSupplyCoverageService();

  return c.json({
    success: true,
    data: service.getIndiaGoodsCoverage(),
  });
});