import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceCommandCenterService } from "../services";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinanceCommandCenterRoute extends BaseFinanceRoute {}

const handler = new FinanceCommandCenterRoute();

export const financeCommandCenterRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): FinanceCommandCenterService {
  return new FinanceCommandCenterService(c.env.DB);
}

financeCommandCenterRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const report = await service(c).getCommandCenter({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId,
      userId: handler.userId(c) || null,
      filters: {
        organizationId,
        financialYearId: c.req.query("financialYearId") ?? null,
        accountingPeriodId: c.req.query("accountingPeriodId") ?? null,
        fromDate: c.req.query("fromDate") ?? null,
        toDate: c.req.query("toDate") ?? null,
      },
    });

    return handler.ok({ report });
  }),
);