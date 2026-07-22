import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { ExecutionExecutor } from "../executors";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ExecutionRoute extends BaseFinanceRoute {}

const handler = new ExecutionRoute();

export const executionRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

executionRoutes.post("/execute", async (c) =>
  handler.execute(async () => {
    const input = await handler.json<any>(c);
    const financeTenantId = await handler.financeTenantId(c);

    const result = await new ExecutionExecutor(c.env.DB).execute(
      {
        tenantId: handler.tenantCode(c),
        financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        userId: handler.userId(c),
        timestamp: new Date().toISOString(),
      },
      input,
    );

    if (!result.success) {
      return handler.fail(
        "EXECUTION_FAILED",
        result.issues[0]?.message || "Execution failed.",
        400,
        result.issues,
      );
    }

    return handler.ok({
      execution: result.data,
      issues: result.issues,
      events: result.events,
      explanation: result.explanation,
      executionTimeMs: result.executionTimeMs,
    });
  }),
);