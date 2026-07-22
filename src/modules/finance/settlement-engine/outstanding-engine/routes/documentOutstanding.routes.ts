import { Hono } from "hono";

import { BaseFinanceRoute } from "../../../shared/base/BaseFinanceRoute";

import {
  DocumentOutstandingRepository,
} from "../repositories";

import {
  DocumentOutstandingService,
} from "../services";

import {
  DocumentOutstandingReportService,
} from "../services";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DocumentOutstandingRoute extends BaseFinanceRoute {}

const handler = new DocumentOutstandingRoute();

export const documentOutstandingRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function reportService(c: any): DocumentOutstandingReportService {
  return new DocumentOutstandingReportService(
    new DocumentOutstandingRepository(c.env.DB),
  );
}

function service(c: any): DocumentOutstandingService {
  return new DocumentOutstandingService(
    new DocumentOutstandingRepository(c.env.DB),
  );
}

function asStringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : null;
}

function asMetadata(
  value: unknown,
): Record<string, unknown> | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return undefined;
}

documentOutstandingRoutes.post("/initialize", async (c) =>
  handler.execute(async () => {
    const body = await handler.json<Record<string, unknown>>(c);

    const outstanding = await service(c).initialize(
      {
        tenantId: String(body.tenantId ?? handler.tenantCode(c)),
        financeTenantId: String(
          body.financeTenantId ??
            await handler.financeTenantId(c),
        ),
        organizationId: String(
          body.organizationId ??
            handler.organizationId(c),
        ),
        financialYearId: asStringOrNull(body.financialYearId),

        documentType: String(body.documentType ?? ""),
        documentId: String(body.documentId ?? ""),
        documentLineId: asStringOrNull(body.documentLineId),

        documentNumber: asStringOrNull(body.documentNumber),
        documentDate: asStringOrNull(body.documentDate),
        dueDate: asStringOrNull(body.dueDate),
        referenceNumber: asStringOrNull(body.referenceNumber),

        partyId: asStringOrNull(body.partyId),
        accountId: asStringOrNull(body.accountId),
        currencyCode: asStringOrNull(body.currencyCode),

        originalAmount: Number(body.originalAmount ?? 0),

        metadata: asMetadata(body.metadata),
      },
      handler.userId(c),
    );

    return handler.created({ outstanding });
  }),
);

documentOutstandingRoutes.get("/open", async (c) =>
  handler.execute(async () => {
    const rows = await service(c).listOpen({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      partyId: c.req.query("partyId") || null,
      accountId: c.req.query("accountId") || null,
    });

    return handler.ok({ rows });
  }),
);

documentOutstandingRoutes.get("/party/:partyId", async (c) =>
  handler.execute(async () => {
    const rows = await service(c).listByParty({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      partyId: handler.pathId(c, "partyId"),
    });

    return handler.ok({ rows });
  }),
);

documentOutstandingRoutes.get("/account/:accountId", async (c) =>
  handler.execute(async () => {
    const rows = await service(c).listByAccount({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      accountId: handler.pathId(c, "accountId"),
    });

    return handler.ok({ rows });
  }),
);

documentOutstandingRoutes.post("/recalculate-ageing", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const rows = await service(c).recalculateAgeBuckets({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      asOfDate:
        typeof body.asOfDate === "string"
          ? body.asOfDate
          : new Date().toISOString().slice(0, 10),
      partyId:
        typeof body.partyId === "string"
          ? body.partyId
          : null,
      accountId:
        typeof body.accountId === "string"
          ? body.accountId
          : null,
      userId: handler.userId(c),
    });

    return handler.ok({ rows });
  }),
);

documentOutstandingRoutes.get("/reports/register", async (c) =>
  handler.execute(async () => {
    const rows =
      await reportService(c).outstandingRegister({
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        partyId: c.req.query("partyId") || null,
        accountId: c.req.query("accountId") || null,
      });

    return handler.ok({ rows });
  }),
);

documentOutstandingRoutes.get("/reports/ageing", async (c) =>
  handler.execute(async () => {
    const rows =
      await reportService(c).ageingReport({
        tenantId: handler.tenantCode(c),
        financeTenantId: await handler.financeTenantId(c),
        organizationId: handler.organizationId(c),
        partyId: c.req.query("partyId") || null,
        accountId: c.req.query("accountId") || null,
      });

    return handler.ok({ rows });
  }),
);

documentOutstandingRoutes.get("/:documentType/:documentId", async (c) =>
  handler.execute(async () => {
    const row = await service(c).find({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      documentType: handler.pathId(c, "documentType"),
      documentId: handler.pathId(c, "documentId"),
      documentLineId: c.req.query("documentLineId") || null,
    });

    return handler.ok({ outstanding: row });
  }),
);