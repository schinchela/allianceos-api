import { Hono } from "hono";

import { BaseFinanceRoute } from "../../../../shared/base/BaseFinanceRoute";

import {
  DirectTaxChallanRepository,
} from "../repositories";

import {
  DirectTaxChallanService,
} from "../services";

import {
  buildDirectTaxChallanListFilter,
  validateCreateDirectTaxChallan,
  validateMarkDirectTaxChallanPaid,
} from "../validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DirectTaxChallanRoute extends BaseFinanceRoute {}

const handler = new DirectTaxChallanRoute();

export const directTaxChallanRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(
  c: any,
): DirectTaxChallanService {
  return new DirectTaxChallanService(
    new DirectTaxChallanRepository(c.env.DB),
  );
}

directTaxChallanRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const filters = buildDirectTaxChallanListFilter({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId: c.req.query("financialYearId") ?? null,
      challanCode: c.req.query("challanCode") ?? null,
      sectionReference: c.req.query("sectionReference") ?? null,
      status: c.req.query("status") ?? null,
      fromDate: c.req.query("fromDate") ?? null,
      toDate: c.req.query("toDate") ?? null,
    });

    const challans = await service(c).list(filters);

    return handler.ok({ challans });
  }),
);

directTaxChallanRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const body = await handler.json<Record<string, unknown>>(c);

    const input = validateCreateDirectTaxChallan({
      ...body,
      tenantId: body.tenantId ?? handler.tenantCode(c),
      financeTenantId:
        body.financeTenantId ??
        await handler.financeTenantId(c),
    });

    const challan = await service(c).create(
      input,
      handler.userId(c),
    );

    return handler.created({ challan });
  }),
);

directTaxChallanRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const challan = await service(c).findById({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      id: handler.pathId(c, "id"),
    });

    return handler.ok({ challan });
  }),
);

directTaxChallanRoutes.post("/:id/ready", async (c) =>
  handler.execute(async () => {
    const challan = await service(c).markReady({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      id: handler.pathId(c, "id"),
      userId: handler.userId(c),
    });

    return handler.ok({ challan });
  }),
);

directTaxChallanRoutes.post("/:id/submit", async (c) =>
  handler.execute(async () => {
    const challan = await service(c).markSubmitted({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      id: handler.pathId(c, "id"),
      userId: handler.userId(c),
    });

    return handler.ok({ challan });
  }),
);

directTaxChallanRoutes.post("/:id/paid", async (c) =>
  handler.execute(async () => {
    const input = validateMarkDirectTaxChallanPaid(
      await handler.json(c),
    );

    const challan = await service(c).markPaid({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      id: handler.pathId(c, "id"),
      userId: handler.userId(c),
      input,
    });

    return handler.ok({ challan });
  }),
);

directTaxChallanRoutes.post("/:id/cancel", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const challan = await service(c).cancel({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      id: handler.pathId(c, "id"),
      userId: handler.userId(c),
      remarks:
        typeof body.remarks === "string"
          ? body.remarks
          : null,
    });

    return handler.ok({ challan });
  }),
);