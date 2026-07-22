import { Hono } from "hono";

import { BaseFinanceRoute, } from "../../shared/base/BaseFinanceRoute";
import { FinancialYearsService } from "../services/financialYears.service";
import {
  validateCreateAccountingPeriodDto,
  validateCreateFinancialYearDto,
  validateUpdateAccountingPeriodDto,
  validateUpdateFinancialYearDto,
} from "../validators/financialYears.validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinancialYearsRoute extends BaseFinanceRoute {}

const handler = new FinancialYearsRoute();

export const financialYearsRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();



function requiredUserId(c: any) {
  return handler.userId(c) || "";
}

financialYearsRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const years = await service.listFinancialYears({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
    });

    return handler.ok({ years });
  }),
);

financialYearsRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);
    const dto = validateCreateFinancialYearDto(await handler.json(c));

    const year = await service.createFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      userId: requiredUserId(c),
      dto,
    });

    return handler.created({ year });
  }),
);

financialYearsRoutes.get("/:financialYearId/periods", async (c) =>
  handler.execute(async () => {
    const financialYearId = handler.pathId(c, "financialYearId");

    const periods = await c.env.DB.prepare(
      `
      SELECT
        id,
        financial_year_id,
        period_code,
        period_name,
        start_date,
        end_date,
        status,
        is_adjustment_period
      FROM finance_accounting_periods
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND financial_year_id = ?
      ORDER BY start_date
      `,
    )
      .bind(
        handler.tenantCode(c),
        await handler.financeTenantId(c),
        handler.organizationId(c),
        financialYearId,
      )
      .all();

    return handler.ok({
      periods: periods.results ?? [],
    });
  }),
);

financialYearsRoutes.get("/:financialYearId", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const data = await service.getFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
    });

    return handler.ok(data);
  }),
);

financialYearsRoutes.put("/:financialYearId", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);
    const dto = validateUpdateFinancialYearDto(await handler.json(c));

    const year = await service.updateFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
      userId: requiredUserId(c),
      dto,
    });

    return handler.ok({ year });
  }),
);

financialYearsRoutes.delete("/:financialYearId", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    await service.deleteFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
    });

    return handler.deleted();
  }),
);

financialYearsRoutes.post("/:financialYearId/set-current", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const year = await service.setCurrentFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ year });
  }),
);

financialYearsRoutes.post("/:financialYearId/open", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const year = await service.openFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ year });
  }),
);

financialYearsRoutes.post("/:financialYearId/close", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const year = await service.closeFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ year });
  }),
);

financialYearsRoutes.post("/:financialYearId/lock", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const year = await service.lockFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ year });
  }),
);

financialYearsRoutes.post("/:financialYearId/reopen", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const year = await service.reopenFinancialYear({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: handler.pathId(c, "financialYearId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ year });
  }),
);

financialYearsRoutes.get("/periods/list", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const periods = await service.listAccountingPeriods({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: c.req.query("financialYearId") || undefined,
    });

    return handler.ok({ periods });
  }),
);

financialYearsRoutes.post("/periods", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);
    const dto = validateCreateAccountingPeriodDto(await handler.json(c));

    const period = await service.createAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      userId: requiredUserId(c),
      dto,
    });

    return handler.created({ period });
  }),
);

financialYearsRoutes.put("/periods/:periodId", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);
    const dto = validateUpdateAccountingPeriodDto(await handler.json(c));

    const period = await service.updateAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      periodId: handler.pathId(c, "periodId"),
      userId: requiredUserId(c),
      dto,
    });

    return handler.ok({ period });
  }),
);

financialYearsRoutes.delete("/periods/:periodId", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    await service.deleteAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      periodId: handler.pathId(c, "periodId"),
    });

    return handler.deleted();
  }),
);

financialYearsRoutes.post("/periods/:periodId/open", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const period = await service.openAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      periodId: handler.pathId(c, "periodId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ period });
  }),
);

financialYearsRoutes.post("/periods/:periodId/close", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const period = await service.closeAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      periodId: handler.pathId(c, "periodId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ period });
  }),
);

financialYearsRoutes.post("/periods/:periodId/lock", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const period = await service.lockAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      periodId: handler.pathId(c, "periodId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ period });
  }),
);

financialYearsRoutes.post("/periods/:periodId/reopen", async (c) =>
  handler.execute(async () => {
    const service = new FinancialYearsService(c.env.DB);

    const period = await service.reopenAccountingPeriod({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      periodId: handler.pathId(c, "periodId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ period });
  }),
);