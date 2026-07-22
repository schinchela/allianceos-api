import { Hono } from "hono";

import {
  BaseFinanceRoute,
} from "../../shared/base/BaseFinanceRoute";
import {
  FinanceAnalyticsRepository,
} from "../repositories";
import {
  FinanceAnalyticsService,
} from "../services";
import type {
  FinanceInsightStatus,
} from "../entities";

type Bindings = {
  DB: D1Database;
};

type Variables = {
  tenantId?: string;
  userId?: string;
};

class AnalyticsRoute
  extends BaseFinanceRoute {}

const handler =
  new AnalyticsRoute();

export const financeAnalyticsRoutes =
  new Hono<{
    Bindings: Bindings;
    Variables: Variables;
  }>();

function service(c: any) {
  return new FinanceAnalyticsService(
    new FinanceAnalyticsRepository(
      c.env.DB,
    ),
  );
}

function scope(c: any) {
  const financialYearId =
    c.req.query("financialYearId");

  if (!financialYearId) {
    throw new Error(
      "financialYearId is required.",
    );
  }

  return {
    tenantId:
      handler.tenantCode(c),
    financeTenantId:
      handler.financeTenantId(c),
    organizationId:
      handler.organizationId(c),
    financialYearId,
  };
}

financeAnalyticsRoutes.get(
  "/overview",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const overview =
        await service(c).overview({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
        });

      return handler.ok({
        overview,
      });
    }),
);

financeAnalyticsRoutes.get(
  "/performance",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const performance =
        await service(c).performance({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
          months:
            Number(
              c.req.query("months") ||
                12,
            ),
        });

      return handler.ok({
        performance,
      });
    }),
);

financeAnalyticsRoutes.get(
  "/cashflow",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const cashflow =
        await service(c).cashflow({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
          months:
            Number(
              c.req.query("months") ||
                12,
            ),
        });

      return handler.ok({
        cashflow,
      });
    }),
);

financeAnalyticsRoutes.get(
  "/working-capital",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const workingCapital =
        await service(c).workingCapital({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
          months:
            Number(
              c.req.query("months") ||
                12,
            ),
        });

      return handler.ok({
        workingCapital,
      });
    }),
);

financeAnalyticsRoutes.get(
  "/profitability",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const profitability =
        await service(c).profitability({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
          months:
            Number(
              c.req.query("months") ||
                12,
            ),
        });

      return handler.ok({
        profitability,
      });
    }),
);

financeAnalyticsRoutes.get(
  "/controls",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const controls =
        await service(c).controls({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
        });

      return handler.ok({
        controls,
      });
    }),
);

financeAnalyticsRoutes.post(
  "/refresh",
  async (c) =>
    handler.execute(async () => {
      const resolved = scope(c);

      const insights =
        await service(c).refresh({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
          userId:
            handler.userId(c),
        });

      return handler.ok({
        insights,
      });
    }),
);

financeAnalyticsRoutes.post(
  "/insights/:id/status",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, unknown>
        >(c);

      const status =
        String(
          body.status || "",
        ).toUpperCase();

      if (
        ![
          "OPEN",
          "ACKNOWLEDGED",
          "RESOLVED",
          "DISMISSED",
        ].includes(status)
      ) {
        throw new Error(
          "Unsupported insight status.",
        );
      }

      const resolved = scope(c);

      const insight =
        await service(c).updateStatus({
          ...resolved,
          financeTenantId:
            await resolved.financeTenantId,
          id: c.req.param("id"),
          status:
            status as FinanceInsightStatus,
          notes:
            typeof body.notes === "string"
              ? body.notes
              : null,
          userId:
            handler.userId(c),
        });

      return handler.ok({
        insight,
      });
    }),
);
