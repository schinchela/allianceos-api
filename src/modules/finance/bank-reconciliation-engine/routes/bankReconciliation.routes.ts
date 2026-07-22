import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { BankMatchingService } from "../matching";
import { BankReconciliationService } from "../services";
import { BankSuggestionService } from "../suggestion-engine";
import { BankReconciliationExecutionService } from "../execution";
import { BankReconciliationWorkflowService } from "../reconciliation";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class BankReconciliationRoute extends BaseFinanceRoute {}

const handler = new BankReconciliationRoute();

export const bankReconciliationRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function reconciliationWorkflowService(c: any): BankReconciliationWorkflowService {
  return new BankReconciliationWorkflowService(c.env.DB);
}

function executionService(c: any): BankReconciliationExecutionService {
  return new BankReconciliationExecutionService(c.env.DB);
}

async function context(c: any) {
  return {
    tenantId: handler.tenantCode(c),
    financeTenantId: await handler.financeTenantId(c),
    userId: handler.userId(c),
  };
}


function suggestionService(c: any): BankSuggestionService {
  return new BankSuggestionService(c.env.DB);
}

function service(c: any): BankReconciliationService {
  return new BankReconciliationService(c.env.DB);
}

function matchingService(c: any): BankMatchingService {
  return new BankMatchingService(c.env.DB);
}

bankReconciliationRoutes.post("/sessions", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const session = await service(c).createSession({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        financialYearId: body.financialYearId,
        bankAccountId: body.bankAccountId,
        documentId: body.documentId ?? null,
        providerCode: body.providerCode ?? null,
        metadata: body.metadata ?? null,
      },
    });

    return handler.ok({ session });
  }),
);

bankReconciliationRoutes.get("/sessions", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const sessions = await service(c).listSessions({
      context: await context(c),
      filters: {
        organizationId,
        financialYearId: c.req.query("financialYearId") ?? null,
        bankAccountId: c.req.query("bankAccountId") ?? null,
        status: (c.req.query("status") as any) ?? null,
      },
    });

    return handler.ok({ sessions });
  }),
);

bankReconciliationRoutes.get("/sessions/:id", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const session = await service(c).getSession({
      context: await context(c),
      organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok({ session });
  }),
);

bankReconciliationRoutes.post("/sessions/:id/import-parsed-statement", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await service(c).importParsedStatement({
      context: await context(c),
      input: {
        organizationId: body.organizationId,
        sessionId: c.req.param("id"),
        statement: body.statement,
      },
    });

    return handler.ok(result);
  }),
);

bankReconciliationRoutes.get("/sessions/:id/lines", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const lines = await service(c).listStatementLines({
      context: await context(c),
      organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok({ lines });
  }),
);

bankReconciliationRoutes.post("/sessions/:id/match", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await matchingService(c).matchSession({
      context: await context(c),
      organizationId: body.organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok(result);
  }),
);

bankReconciliationRoutes.get("/sessions/:id/matches", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);
    const ctx = await context(c);

    const repo = new BankReconciliationService(c.env.DB);
    await repo.getSession({
      context: ctx,
      organizationId,
      sessionId: c.req.param("id"),
    });

    const matchingRepo = new (await import("../repository")).BankReconciliationRepository(
      c.env.DB,
    );

    const matches = await matchingRepo.listMatches({
      context: ctx,
      organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok({ matches });
  }),
);

bankReconciliationRoutes.post("/sessions/:id/suggest", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await suggestionService(c).suggestForSession({
      context: await context(c),
      organizationId: body.organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok(result);
  }),
);

bankReconciliationRoutes.get("/sessions/:id/suggestions", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const suggestions = await suggestionService(c).listSuggestions({
      context: await context(c),
      organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok({ suggestions });
  }),
);
bankReconciliationRoutes.post("/suggestions/:id/approve", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const suggestion = await suggestionService(c).approveSuggestion({
      context: await context(c),
      organizationId: body.organizationId,
      suggestionId: c.req.param("id"),
      approvalNotes: body.approvalNotes ?? null,
    });

    return handler.ok({ suggestion });
  }),
);

bankReconciliationRoutes.post("/suggestions/:id/reject", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const suggestion = await suggestionService(c).rejectSuggestion({
      context: await context(c),
      organizationId: body.organizationId,
      suggestionId: c.req.param("id"),
      rejectionReason: body.rejectionReason,
    });

    return handler.ok({ suggestion });
  }),
);


bankReconciliationRoutes.post("/suggestions/:id/execute", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await executionService(c).executeSuggestion({
      context: await context(c),
      organizationId: body.organizationId,
      suggestionId: c.req.param("id"),
    });

    return handler.ok(result);
  }),
);

bankReconciliationRoutes.post("/sessions/:id/reconcile", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await reconciliationWorkflowService(c).reconcileSession({
      context: await context(c),
      organizationId: body.organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok(result);
  }),
);

bankReconciliationRoutes.post("/statement-lines/:id/reconcile", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json();

    const result = await reconciliationWorkflowService(c).reconcileLine({
      context: await context(c),
      organizationId: body.organizationId,
      sessionId: body.sessionId,
      statementLineId: c.req.param("id"),
    });

    return handler.ok(result);
  }),
);

bankReconciliationRoutes.get("/sessions/:id/events", async (c) =>
  handler.execute(async () => {
    const organizationId = handler.organizationId(c);

    const events = await service(c).listEvents({
      context: await context(c),
      organizationId,
      sessionId: c.req.param("id"),
    });

    return handler.ok({ events });
  }),
);