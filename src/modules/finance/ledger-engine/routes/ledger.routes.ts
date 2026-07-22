import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { LedgerRepository } from "../repositories/ledger.repository";
import { LedgerService } from "../services/ledger.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class LedgerRoute extends BaseFinanceRoute {}

const handler = new LedgerRoute();

export const ledgerRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): LedgerService {
  return new LedgerService(new LedgerRepository(c.env.DB));
}

ledgerRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const entries = await service(c).listEntries({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      accountId: c.req.query("accountId") || undefined,
      partyId: c.req.query("partyId") || undefined,
      postingRequestId: c.req.query("postingRequestId") || undefined,
      fromDate: c.req.query("fromDate") || undefined,
      toDate: c.req.query("toDate") || undefined,
    });

    return handler.ok({ entries });
  }),
);

ledgerRoutes.get("/summary", async (c) =>
  handler.execute(async () => {
    const summary = await service(c).getLedgerSummary(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
    );

    return handler.ok({ summary });
  }),
);

ledgerRoutes.get("/trial-balance-source", async (c) =>
  handler.execute(async () => {
    const rows = await service(c).getTrialBalanceSource(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
    );

    return handler.ok({ rows });
  }),
);

ledgerRoutes.get("/account/:accountId", async (c) =>
  handler.execute(async () => {
    const entries = await service(c).getAccountLedger(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "accountId"),
      c.req.query("fromDate") || undefined,
      c.req.query("toDate") || undefined,
    );

    return handler.ok({ entries });
  }),
);

ledgerRoutes.get("/account/:accountId/balance", async (c) =>
  handler.execute(async () => {
    const balance = await service(c).getAccountBalance(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "accountId"),
    );

    return handler.ok({ balance });
  }),
);

ledgerRoutes.get("/party/:partyId", async (c) =>
  handler.execute(async () => {
    const entries = await service(c).getPartyLedger(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "partyId"),
      c.req.query("fromDate") || undefined,
      c.req.query("toDate") || undefined,
    );

    return handler.ok({ entries });
  }),
);

ledgerRoutes.get("/posting/:postingRequestId", async (c) =>
  handler.execute(async () => {
    const entries = await service(c).getPostingLedger(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "postingRequestId"),
    );

    return handler.ok({ entries });
  }),
);

ledgerRoutes.get("/entry/:ledgerEntryId", async (c) =>
  handler.execute(async () => {
    const entry = await service(c).getEntry(
      handler.tenantCode(c),
      await handler.financeTenantId(c),
      handler.organizationId(c),
      handler.pathId(c, "ledgerEntryId"),
    );

    return handler.ok({ entry });
  }),
);

ledgerRoutes.get("/entry/:ledgerEntryId/events", async (c) =>
  handler.execute(async () => {
    const events = await service(c).listEvents(
      handler.pathId(c, "ledgerEntryId"),
    );

    return handler.ok({ events });
  }),
);