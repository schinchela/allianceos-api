import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";

import { ReportingPostingService } from "../services";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ReportingPostingRoute extends BaseFinanceRoute {}

const handler = new ReportingPostingRoute();

export const reportingPostingRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

reportingPostingRoutes.post("/post", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const service = new ReportingPostingService(c.env.DB);

    const result = await service.post(body);

    return handler.ok(result);
  }),
);