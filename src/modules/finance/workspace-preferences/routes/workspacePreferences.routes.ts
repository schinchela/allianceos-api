import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceWorkspacePreferencesService } from "../services/workspacePreferences.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinanceWorkspacePreferencesRoute extends BaseFinanceRoute {}

const handler = new FinanceWorkspacePreferencesRoute();

export const financeWorkspacePreferencesRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): FinanceWorkspacePreferencesService {
  return new FinanceWorkspacePreferencesService(c.env.DB);
}

financeWorkspacePreferencesRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const userId = handler.userId(c);

    if (!userId) {
      return handler.fail("USER_REQUIRED", "User is required.", 400);
    }

    const preference = await service(c).get({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      userId,
    });

    return handler.ok({ preference });
  }),
);

financeWorkspacePreferencesRoutes.put("/", async (c) =>
  handler.execute(async () => {
    const userId = handler.userId(c);

    if (!userId) {
      return handler.fail("USER_REQUIRED", "User is required.", 400);
    }

    const body = await handler.json<{
      activeFinancialYearId?: string | null;
      activeAccountingPeriodId?: string | null;
      defaultCurrency?: string | null;
      defaultBranchId?: string | null;
      defaultCostCenterId?: string | null;
      defaultProjectId?: string | null;
    }>(c);

    const preference = await service(c).upsert({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      userId,
      ...body,
    });

    return handler.ok({ preference });
  }),
);