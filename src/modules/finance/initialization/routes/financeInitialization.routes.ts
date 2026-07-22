import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceInitializationService } from "../services/financeInitialization.service";
import { validateRunFinanceInitializationDto } from "../validators/initialization.validator";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinanceInitializationRoute extends BaseFinanceRoute {}

const handler = new FinanceInitializationRoute();

export const financeInitializationRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

financeInitializationRoutes.post("/run", async (c) =>
  handler.execute(async () => {
    const service = new FinanceInitializationService(c.env.DB);

    const dto = validateRunFinanceInitializationDto(await handler.json(c));

    const result = await service.runInitialization(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.userId(c),
      dto,
    );

    return handler.created(result);
  }),
);

financeInitializationRoutes.get("/status", async (c) =>
  handler.execute(async () => {
    const service = new FinanceInitializationService(c.env.DB);

    const result = await service.getStatus(
      handler.tenantCode(c),
      handler.organizationId(c),
    );

    return handler.ok(result);
  }),
);

financeInitializationRoutes.get("/runs", async (c) =>
  handler.execute(async () => {
    const service = new FinanceInitializationService(c.env.DB);
    const limitRaw = c.req.query("limit");
    const limit = limitRaw ? Number(limitRaw) : 20;

    const runs = await service.listRuns(
      handler.tenantCode(c),
      handler.organizationId(c),
      Number.isFinite(limit) ? limit : 20,
    );

    return handler.ok({ runs });
  }),
);

financeInitializationRoutes.get("/runs/:runId", async (c) =>
  handler.execute(async () => {
    const service = new FinanceInitializationService(c.env.DB);

    const run = await service.getRun(handler.pathId(c, "runId"));

    return handler.ok({ run });
  }),
);