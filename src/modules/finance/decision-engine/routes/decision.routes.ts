import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { DecisionExecutor } from "../executors";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DecisionRoute extends BaseFinanceRoute {}

const handler = new DecisionRoute();

export const decisionRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function executor(): DecisionExecutor {
  return new DecisionExecutor();
}

decisionRoutes.post("/evaluate", async (c) =>
  handler.execute(async () => {
    const input = await handler.json<any>(c);
    const financeTenantId = await handler.financeTenantId(c);

    const result = await executor().execute(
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
        "DECISION_FAILED",
        result.issues[0]?.message || "Decision evaluation failed.",
        400,
        result.issues,
      );
    }

    return handler.ok({
      decision: result.data,
      issues: result.issues,
      events: result.events,
      explanation: result.explanation,
      executionTimeMs: result.executionTimeMs,
    });
  }),
);