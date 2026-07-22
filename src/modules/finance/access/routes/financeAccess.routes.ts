import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceAccessService } from "../services/financeAccess.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class FinanceAccessRoute extends BaseFinanceRoute {}

const handler = new FinanceAccessRoute();

export const financeAccessRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

financeAccessRoutes.get("/me", async (c) =>
  handler.execute(async () => {
    const service = new FinanceAccessService(c.env.DB);

    const tenantId =
      c.req.header("x-tenant-id") ||
      c.get("tenantId") ||
      "DEFAULT";

    const userId =
      c.req.header("x-user-id") ||
      c.get("userId") ||
      "";

    const data = await service.getFinanceMe({
      tenantCode: tenantId,
      tenantId,
      platformUserId: userId,
    });

   return handler.ok(data);
  }),
);