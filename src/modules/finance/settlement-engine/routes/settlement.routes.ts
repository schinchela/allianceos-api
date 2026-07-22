import { Hono } from "hono";

import {
  ObligationRepository,
} from "../../obligation-engine/repositories";

import {
  BaseFinanceRoute,
} from "../../shared/base/BaseFinanceRoute";

import {
  documentAllocationRoutes,
  DocumentAllocationRepository,
} from "../allocation-engine";

import {
  SettlementExecutor,
} from "../executors";

import {
  SettlementIdempotencyRepository,
  SettlementIdempotencyService,
} from "../hardening";

import {
  documentOutstandingRoutes,
  DocumentOutstandingRepository,
  DocumentOutstandingReportService,
} from "../outstanding-engine";

import {
  SettlementRepository,
} from "../repositories";

import {
  SettlementAllocationService,
} from "../services";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class SettlementRoute extends BaseFinanceRoute {}

const handler = new SettlementRoute();

export const settlementRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

settlementRoutes.route(
  "/allocations",
  documentAllocationRoutes,
);

settlementRoutes.route(
  "/outstanding",
  documentOutstandingRoutes,
);

function repository(c: any): SettlementRepository {
  return new SettlementRepository(c.env.DB);
}

function idempotencyService(
  c: any,
): SettlementIdempotencyService {
  return new SettlementIdempotencyService(
    new SettlementIdempotencyRepository(c.env.DB),
  );
}

function outstandingReportService(
  c: any,
): DocumentOutstandingReportService {
  return new DocumentOutstandingReportService(
    new DocumentOutstandingRepository(c.env.DB),
    new DocumentAllocationRepository(c.env.DB),
  );
}

function executor(c: any): SettlementExecutor {
  return new SettlementExecutor(
    repository(c),
    new ObligationRepository(c.env.DB),
    new SettlementAllocationService(c.env.DB),
  );
}

function context(
  c: any,
  financeTenantId: string,
  input: any,
) {
  return {
    tenantId:
      handler.tenantCode(c),
    financeTenantId,
    organizationId:
      input.organizationId,
    financialYearId:
      input.financialYearId,
    userId:
      handler.userId(c),
    timestamp:
      new Date().toISOString(),
  };
}

function idempotencyKeyFromRequest(c: any): string | null {
  const key =
    c.req.header("Idempotency-Key") ??
    c.req.header("X-Idempotency-Key") ??
    null;

  return typeof key === "string" && key.trim()
    ? key.trim()
    : null;
}

settlementRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const input =
      await handler.json<any>(c);

    const financeTenantId =
      await handler.financeTenantId(c);

    const tenantId =
      handler.tenantCode(c);

    const organizationId =
      String(
        input.organizationId ??
          handler.organizationId(c),
      );

    const idempotencyKey =
      idempotencyKeyFromRequest(c);

    const endpoint =
      "POST /finance/settlements";

    if (idempotencyKey) {
      const idem =
        idempotencyService(c);

      const requestHash =
        idem.requestHash(input);

      const record =
        await idem.reserve({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          requestHash,
          userId:
            handler.userId(c),
        });

      if (
        record.requestHash &&
        record.requestHash !== requestHash
      ) {
        return handler.fail(
          "IDEMPOTENCY_KEY_REUSED",
          "Idempotency key was reused with a different request body.",
          409,
          {
            idempotencyKey,
            existingStatus:
              record.status,
          },
        );
      }

      if (
        record.status === "COMPLETED" &&
        record.response
      ) {
        return handler.ok({
          ...record.response,
          idempotentReplay: true,
        });
      }

      if (record.status === "RESERVED") {
        try {
          const result =
            await executor(c).execute(
              context(c, financeTenantId, input),
              input,
            );

          if (!result.success) {
            const error = {
              code: "SETTLEMENT_FAILED",
              message:
                result.issues[0]?.message ||
                "Settlement failed.",
              issues:
                result.issues,
            };

            await idem.fail({
              tenantId,
              financeTenantId,
              organizationId,
              endpoint,
              idempotencyKey,
              error,
              userId:
                handler.userId(c),
            });

            return handler.fail(
              error.code,
              error.message,
              400,
              error.issues,
            );
          }

          const response = {
            settlement:
              result.data,
            issues:
              result.issues,
            events:
              result.events,
            explanation:
              result.explanation,
            executionTimeMs:
              result.executionTimeMs,
          };

          await idem.complete({
            tenantId,
            financeTenantId,
            organizationId,
            endpoint,
            idempotencyKey,
            response,
            userId:
              handler.userId(c),
          });

          return handler.created(response);
        } catch (error) {
          await idem.fail({
            tenantId,
            financeTenantId,
            organizationId,
            endpoint,
            idempotencyKey,
            error: {
              message:
                error instanceof Error
                  ? error.message
                  : "Settlement failed.",
            },
            userId:
              handler.userId(c),
          });

          throw error;
        }
      }
    }

    const result =
      await executor(c).execute(
        context(c, financeTenantId, input),
        input,
      );

    if (!result.success) {
      return handler.fail(
        "SETTLEMENT_FAILED",
        result.issues[0]?.message ||
          "Settlement failed.",
        400,
        result.issues,
      );
    }

    return handler.created({
      settlement:
        result.data,
      issues:
        result.issues,
      events:
        result.events,
      explanation:
        result.explanation,
      executionTimeMs:
        result.executionTimeMs,
    });
  }),
);

settlementRoutes.post("/:id/reverse", async (c) =>
  handler.execute(async () => {
    const input =
      await handler.json<any>(c);

    const financeTenantId =
      await handler.financeTenantId(c);

    const tenantId =
      handler.tenantCode(c);

    const organizationId =
      String(
        input.organizationId ??
          handler.organizationId(c),
      );

    const settlementId =
      handler.pathId(c, "id");

    const idempotencyKey =
      idempotencyKeyFromRequest(c);

    const endpoint =
      "POST /finance/settlements/:id/reverse";

    if (idempotencyKey) {
      const idem =
        idempotencyService(c);

      const requestHash =
        idem.requestHash({
          settlementId,
          ...input,
        });

      const record =
        await idem.reserve({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          requestHash,
          userId:
            handler.userId(c),
        });

      if (
        record.requestHash &&
        record.requestHash !== requestHash
      ) {
        return handler.fail(
          "IDEMPOTENCY_KEY_REUSED",
          "Idempotency key was reused with a different request body.",
          409,
          {
            idempotencyKey,
            existingStatus:
              record.status,
          },
        );
      }

      if (
        record.status === "COMPLETED" &&
        record.response
      ) {
        return handler.ok({
          ...record.response,
          idempotentReplay: true,
        });
      }

      try {
        const settlement =
          await executor(c).reverse({
            context:
              context(c, financeTenantId, {
                ...input,
                organizationId,
              }),
            organizationId,
            settlementId,
            reason:
              input.reason ||
              "Settlement reversed.",
          });

        const response = {
          settlement,
        };

        await idem.complete({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          response,
          userId:
            handler.userId(c),
        });

        return handler.ok(response);
      } catch (error) {
        await idem.fail({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          error: {
            message:
              error instanceof Error
                ? error.message
                : "Settlement reverse failed.",
          },
          userId:
            handler.userId(c),
        });

        throw error;
      }
    }

    const settlement =
      await executor(c).reverse({
        context:
          context(c, financeTenantId, {
            ...input,
            organizationId,
          }),
        organizationId,
        settlementId,
        reason:
          input.reason ||
          "Settlement reversed.",
      });

    return handler.ok({ settlement });
  }),
);

settlementRoutes.post("/:id/cancel", async (c) =>
  handler.execute(async () => {
    const input =
      await handler.json<any>(c);

    const financeTenantId =
      await handler.financeTenantId(c);

    const tenantId =
      handler.tenantCode(c);

    const organizationId =
      String(
        input.organizationId ??
          handler.organizationId(c),
      );

    const settlementId =
      handler.pathId(c, "id");

    const idempotencyKey =
      idempotencyKeyFromRequest(c);

    const endpoint =
      "POST /finance/settlements/:id/cancel";

    if (idempotencyKey) {
      const idem =
        idempotencyService(c);

      const requestHash =
        idem.requestHash({
          settlementId,
          ...input,
        });

      const record =
        await idem.reserve({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          requestHash,
          userId:
            handler.userId(c),
        });

      if (
        record.requestHash &&
        record.requestHash !== requestHash
      ) {
        return handler.fail(
          "IDEMPOTENCY_KEY_REUSED",
          "Idempotency key was reused with a different request body.",
          409,
          {
            idempotencyKey,
            existingStatus:
              record.status,
          },
        );
      }

      if (
        record.status === "COMPLETED" &&
        record.response
      ) {
        return handler.ok({
          ...record.response,
          idempotentReplay: true,
        });
      }

      try {
        const settlement =
          await executor(c).cancel({
            context:
              context(c, financeTenantId, {
                ...input,
                organizationId,
              }),
            organizationId,
            settlementId,
            reason:
              input.reason ||
              "Settlement cancelled.",
          });

        const response = {
          settlement,
        };

        await idem.complete({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          response,
          userId:
            handler.userId(c),
        });

        return handler.ok(response);
      } catch (error) {
        await idem.fail({
          tenantId,
          financeTenantId,
          organizationId,
          endpoint,
          idempotencyKey,
          error: {
            message:
              error instanceof Error
                ? error.message
                : "Settlement cancel failed.",
          },
          userId:
            handler.userId(c),
        });

        throw error;
      }
    }

    const settlement =
      await executor(c).cancel({
        context:
          context(c, financeTenantId, {
            ...input,
            organizationId,
          }),
        organizationId,
        settlementId,
        reason:
          input.reason ||
          "Settlement cancelled.",
      });

    return handler.ok({ settlement });
  }),
);

settlementRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const financeTenantId =
      await handler.financeTenantId(c);

    const organizationId =
      handler.organizationId(c);

    const settlements =
      await repository(c).listSettlements({
        financeTenantId,
        organizationId,
        filters: {
          financialYearId:
            c.req.query("financialYearId") || null,
          sourceDocumentType:
            c.req.query("sourceDocumentType") || null,
          sourceDocumentId:
            c.req.query("sourceDocumentId") || null,
          ownerDocumentType:
            c.req.query("ownerDocumentType") || null,
          ownerDocumentId:
            c.req.query("ownerDocumentId") || null,
          partyId:
            c.req.query("partyId") || null,
          accountId:
            c.req.query("accountId") || null,
          status:
            (c.req.query("status") as any) || null,
          fromDate:
            c.req.query("fromDate") || null,
          toDate:
            c.req.query("toDate") || null,
        },
      });

    return handler.ok({ settlements });
  }),
);

settlementRoutes.get(
  "/suggestions/open-obligations",
  async (c) =>
    handler.execute(async () => {
      const financeTenantId =
        await handler.financeTenantId(c);

      const organizationId =
        handler.organizationId(c);

      const obligations =
        await repository(c).suggestOpenObligations({
          financeTenantId,
          organizationId,
          partyId:
            c.req.query("partyId") || null,
          accountId:
            c.req.query("accountId") || null,
          obligationType:
            c.req.query("obligationType") || null,
          limit:
            Number(c.req.query("limit") || 50),
        });

      return handler.ok({ obligations });
    }),
);

settlementRoutes.get(
  "/reports/outstanding-register",
  async (c) =>
    handler.execute(async () => {
      const rows =
        await outstandingReportService(c)
          .outstandingRegister({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(c),
            organizationId:
              handler.organizationId(c),
            partyId:
              c.req.query("partyId") || null,
            accountId:
              c.req.query("accountId") || null,
          });

      return handler.ok({ rows });
    }),
);

settlementRoutes.get(
  "/reports/settlement-register",
  async (c) =>
    handler.execute(async () => {
      const financeTenantId =
        await handler.financeTenantId(c);

      const organizationId =
        handler.organizationId(c);

      const rows =
        await repository(c).settlementRegister({
          financeTenantId,
          organizationId,
          fromDate:
            c.req.query("fromDate") || null,
          toDate:
            c.req.query("toDate") || null,
          status:
            c.req.query("status") || null,
        });

      return handler.ok({ rows });
    }),
);

settlementRoutes.get(
  "/reports/allocation-history",
  async (c) =>
    handler.execute(async () => {
      const rows =
        await outstandingReportService(c)
          .allocationHistory({
            settlementId:
              c.req.query("settlementId") || null,
            sourceDocumentType:
              c.req.query("sourceDocumentType") || null,
            sourceDocumentId:
              c.req.query("sourceDocumentId") || null,
            targetDocumentType:
              c.req.query("targetDocumentType") || null,
            targetDocumentId:
              c.req.query("targetDocumentId") || null,
          });

      return handler.ok({ rows });
    }),
);

settlementRoutes.get(
  "/reports/aging",
  async (c) =>
    handler.execute(async () => {
      const rows =
        await outstandingReportService(c)
          .ageingReport({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(c),
            organizationId:
              handler.organizationId(c),
            partyId:
              c.req.query("partyId") || null,
            accountId:
              c.req.query("accountId") || null,
          });

      return handler.ok({ rows });
    }),
);

settlementRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const financeTenantId =
      await handler.financeTenantId(c);

    const organizationId =
      handler.organizationId(c);

    const settlementId =
      handler.pathId(c, "id");

    const repo =
      repository(c);

    const settlement =
      await repo.getSettlement({
        financeTenantId,
        organizationId,
        settlementId,
      });

    const matches =
      await repo.listSettlementMatches({
        settlementId,
      });

    return handler.ok({
      settlement,
      matches,
    });
  }),
);