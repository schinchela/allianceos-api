import { Hono } from "hono";

import {
  ReverseChargeService,
} from "../services";

import type {
  ReverseChargeInput,
} from "../entities";

const reverseChargeRoutes = new Hono();

const service =
  new ReverseChargeService();

reverseChargeRoutes.post(
  "/determine",
  async (c) => {
    const input =
      await c.req.json<ReverseChargeInput>();

    const result =
      await service.determine(input);

    return c.json({
      success: true,
      data: result,
    });
  },
);

export {
  reverseChargeRoutes,
};