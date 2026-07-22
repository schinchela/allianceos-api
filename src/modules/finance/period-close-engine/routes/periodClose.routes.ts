import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinancePeriodCloseService } from "../services";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinancePeriodCloseRoute extends BaseFinanceRoute {}

const handler = new FinancePeriodCloseRoute();

export const financePeriodCloseRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): FinancePeriodCloseService {
  return new FinancePeriodCloseService(c.env.DB);
}

async function context(c: any) {
  return {
    tenantId: handler.tenantCode(c),
    financeTenantId: await handler.financeTenantId(c),
    userId: handler.userId(c),
  };
}

financePeriodCloseRoutes.post("/locks", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const lock = await service(c).createLock({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        financialYearId: body.financialYearId,
        scope: body.scope,
        periodCode: body.periodCode,
        fromDate: body.fromDate,
        toDate: body.toDate,
        reason: body.reason ?? null,
        metadata: body.metadata ?? null,
      },
    });

    return handler.ok({ lock });
  }),
);

financePeriodCloseRoutes.get("/locks", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const locks = await service(c).listLocks({
      context: await context(c),
      filters: {
        organizationId,
        financialYearId: c.req.query("financialYearId") ?? null,
        status: (c.req.query("status") as any) ?? null,
        scope: (c.req.query("scope") as any) ?? null,
        fromDate: c.req.query("fromDate") ?? null,
        toDate: c.req.query("toDate") ?? null,
      },
    });

    return handler.ok({ locks });
  }),
);

financePeriodCloseRoutes.get("/check", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);
    const financialYearId = c.req.query("financialYearId");
    const postingDate = c.req.query("postingDate");

    const result = await service(c).checkDate({
      context: await context(c),
      input: {
        organizationId,
        financialYearId: financialYearId ?? "",
        postingDate: postingDate ?? "",
      },
    });

    return handler.ok(result);
  }),
);

financePeriodCloseRoutes.post("/locks/:id/release", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const lock = await service(c).releaseLock({
      context: await context(c),
      lockId: c.req.param("id"),
      input: {
        organizationId: body.organizationId,
        reason: body.reason ?? null,
        metadata: body.metadata ?? null,
      },
    });

    return handler.ok({ lock });
  }),
);

financePeriodCloseRoutes.post("/locks/:id/void", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const lock = await service(c).voidLock({
      context: await context(c),
      lockId: c.req.param("id"),
      input: {
        organizationId: body.organizationId,
        reason: body.reason ?? null,
        metadata: body.metadata ?? null,
      },
    });

    return handler.ok({ lock });
  }),
);

financePeriodCloseRoutes.get("/locks/:id/audit", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const audit = await service(c).listAudit({
      context: await context(c),
      organizationId,
      periodLockId: c.req.param("id"),
    });

    return handler.ok({ audit });
  }),
);