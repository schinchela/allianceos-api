import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceTraceService } from "../services";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinanceTraceRoute extends BaseFinanceRoute {}

const handler = new FinanceTraceRoute();

export const financeTraceRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): FinanceTraceService {
  return new FinanceTraceService(c.env.DB);
}

financeTraceRoutes.get("/:sourceEngine/:sourceType/:sourceId", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const trace = await service(c).getTrace({
      context: {
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId,
        userId: handler.userId(c),
      },
      request: {
        sourceEngine: c.req.param("sourceEngine"),
        sourceType: c.req.param("sourceType"),
        sourceId: c.req.param("sourceId"),
      },
    });

    return handler.ok({ trace });
  }),
);