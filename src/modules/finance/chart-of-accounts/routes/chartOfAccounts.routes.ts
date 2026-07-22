import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { ChartOfAccountsService } from "../services/chartOfAccounts.service";
import {
  validateCreateAccountDto,
  validateCreateAccountGroupDto,
  validateUpdateAccountDto,
  validateUpdateAccountGroupDto,
} from "../validators/chartOfAccounts.validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ChartOfAccountsRoute extends BaseFinanceRoute {}

const handler = new ChartOfAccountsRoute();

export const chartOfAccountsRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

chartOfAccountsRoutes.get("/groups", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const groups = await service.listGroups(
      handler.tenantCode(c),
      handler.organizationId(c),
    );

    return handler.ok({ groups });
  }),
);

chartOfAccountsRoutes.post("/groups", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const dto = validateCreateAccountGroupDto(await handler.json(c));

    const group = await service.createGroup(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.userId(c),
      dto,
    );

    return handler.created({ group });
  }),
);

chartOfAccountsRoutes.get("/groups/:groupId", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const group = await service.getGroup(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "groupId"),
    );

    return handler.ok({ group });
  }),
);

chartOfAccountsRoutes.put("/groups/:groupId", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const dto = validateUpdateAccountGroupDto(await handler.json(c));

    const group = await service.updateGroup(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "groupId"),
      handler.userId(c),
      dto,
    );

    return handler.ok({ group });
  }),
);

chartOfAccountsRoutes.delete("/groups/:groupId", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    await service.deleteGroup(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "groupId"),
      handler.userId(c),
    );

    return handler.deleted();
  }),
);

chartOfAccountsRoutes.get("/accounts", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const accounts = await service.listAccounts(
      handler.tenantCode(c),
      handler.organizationId(c),
    );

    return handler.ok({ accounts });
  }),
);

chartOfAccountsRoutes.post("/accounts", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const dto = validateCreateAccountDto(await handler.json(c));

    const account = await service.createAccount(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.userId(c),
      dto,
    );

    return handler.created({ account });
  }),
);

chartOfAccountsRoutes.get("/accounts/:accountId", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const account = await service.getAccount(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "accountId"),
    );

    return handler.ok({ account });
  }),
);

chartOfAccountsRoutes.put("/accounts/:accountId", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const dto = validateUpdateAccountDto(await handler.json(c));

    const account = await service.updateAccount(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "accountId"),
      handler.userId(c),
      dto,
    );

    return handler.ok({ account });
  }),
);

chartOfAccountsRoutes.delete("/accounts/:accountId", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    await service.deleteAccount(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "accountId"),
      handler.userId(c),
    );

    return handler.deleted();
  }),
);

chartOfAccountsRoutes.get("/export", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const data = await service.exportChartOfAccounts(
      handler.tenantCode(c),
      handler.organizationId(c),
    );

    return handler.ok(data);
  }),
);

chartOfAccountsRoutes.post("/import/validate", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const result = await service.validateImport(
      handler.tenantCode(c),
      handler.organizationId(c),
      await handler.json(c),
    );

    return handler.ok(result);
  }),
);

chartOfAccountsRoutes.post("/import", async (c) =>
  handler.execute(async () => {
    const service = new ChartOfAccountsService(c.env.DB);

    const result = await service.importChartOfAccounts(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.userId(c),
      await handler.json(c),
    );

    return handler.ok(result);
  }),
);