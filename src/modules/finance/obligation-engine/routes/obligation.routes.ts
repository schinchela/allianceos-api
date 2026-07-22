import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { ObligationExecutor } from "../executors";
import { ObligationRepository } from "../repositories";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ObligationRoute extends BaseFinanceRoute {}

const handler = new ObligationRoute();

export const obligationRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function repository(c: any): ObligationRepository {
  return new ObligationRepository(c.env.DB);
}

function executor(c: any): ObligationExecutor {
  return new ObligationExecutor(repository(c));
}

obligationRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const input = await handler.json<any>(c);
    const financeTenantId = await handler.financeTenantId(c);

    const result = await executor(c).execute(
      {
        tenantId: handler.tenantCode(c),
        financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        userId: handler.userId(c),
        timestamp: new Date().toISOString(),
      },
      {
        action: "RAISE",
        input,
      },
    );

    if (!result.success) {
      return handler.fail(
        "OBLIGATION_FAILED",
        result.issues[0]?.message || "Obligation failed.",
        400,
        result.issues,
      );
    }

    return handler.created({
      obligation: result.data,
      issues: result.issues,
      events: result.events,
      explanation: result.explanation,
      executionTimeMs: result.executionTimeMs,
    });
  }),
);

obligationRoutes.post("/:id/adjust", async (c) =>
  handler.execute(async () => {
    const input = await handler.json<any>(c);
    const financeTenantId = await handler.financeTenantId(c);

    const result = await executor(c).execute(
      {
        tenantId: handler.tenantCode(c),
        financeTenantId,
        organizationId: input.organizationId,
        financialYearId: input.financialYearId,
        userId: handler.userId(c),
        timestamp: new Date().toISOString(),
      },
      {
        action: "ADJUST",
        input: {
          ...input,
          obligationId: handler.pathId(c, "id"),
        },
      },
    );

    if (!result.success) {
      return handler.fail(
        "OBLIGATION_ADJUST_FAILED",
        result.issues[0]?.message || "Obligation adjustment failed.",
        400,
        result.issues,
      );
    }

    return handler.ok({
      obligation: result.data,
      issues: result.issues,
      events: result.events,
      explanation: result.explanation,
      executionTimeMs: result.executionTimeMs,
    });
  }),
);

obligationRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const financeTenantId = await handler.financeTenantId(c);
    const organizationId = handler.organizationId(c);

    const obligations = await repository(c).listObligations({
      financeTenantId,
      organizationId,
      filters: {
        organizationId,
        financialYearId: c.req.query("financialYearId") || null,
        ownerDocumentType: c.req.query("ownerDocumentType") || null,
        ownerDocumentId: c.req.query("ownerDocumentId") || null,
        sourceDocumentType: c.req.query("sourceDocumentType") || null,
        sourceDocumentId: c.req.query("sourceDocumentId") || null,
        partyId: c.req.query("partyId") || null,
        accountId: c.req.query("accountId") || null,
        obligationType: c.req.query("obligationType") as any || null,
        status: c.req.query("status") as any || null,
      },
    });

    return handler.ok({ obligations });
  }),
);

obligationRoutes.get("/outstanding", async (c) =>
  handler.execute(async () => {
    const financeTenantId = await handler.financeTenantId(c);
    const organizationId = handler.organizationId(c);

    const obligations = await repository(c).listOutstanding({
      financeTenantId,
      organizationId,
      partyId: c.req.query("partyId") || null,
      accountId: c.req.query("accountId") || null,
    });

    return handler.ok({ obligations });
  }),
);

obligationRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const financeTenantId = await handler.financeTenantId(c);
    const organizationId = handler.organizationId(c);

    const obligation = await repository(c).getObligation({
      financeTenantId,
      organizationId,
      obligationId: handler.pathId(c, "id"),
    });

    return handler.ok({ obligation });
  }),
);