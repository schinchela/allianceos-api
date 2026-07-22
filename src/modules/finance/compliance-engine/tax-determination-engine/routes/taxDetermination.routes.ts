import { Hono } from "hono";

import type {
  Bindings,
} from "../../../../../types/env";

import {
  TaxDeterminationService,
} from "../services";

export const taxDeterminationRoutes =
  new Hono<{ Bindings: Bindings }>();

taxDeterminationRoutes.get(
  "/pipeline",
  async (c) => {
    const service =
      new TaxDeterminationService(
        c.env.DB,
      );

    return c.json({
      success: true,
      data: service.listPipelineStages(),
    });
  },
);

taxDeterminationRoutes.post(
  "/determine",
  async (c) => {
    try {
      const body =
        await c.req.json();

      const service =
        new TaxDeterminationService(
          c.env.DB,
        );

      const result =
        await service.determine(body);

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
              : "Failed to determine tax.",
        },
        400,
      );
    }
  },
);
