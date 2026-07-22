import { Hono } from "hono";

import { BaseFinanceRoute } from "../../../../shared/base/BaseFinanceRoute";

import {
  DirectTaxChallanRepository,
} from "../../challan/repositories";

import {
  DirectTaxReturnRepository,
} from "../repositories";

import {
  DirectTaxReturnService,
} from "../services";

import {
  buildDirectTaxReturnListFilter,
  validateCreateDirectTaxReturn,
  validateMarkDirectTaxReturnFiled,
} from "../validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DirectTaxReturnRoute extends BaseFinanceRoute {}

const handler = new DirectTaxReturnRoute();

export const directTaxReturnRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(
  c: any,
): DirectTaxReturnService {
  return new DirectTaxReturnService(
    new DirectTaxReturnRepository(c.env.DB),
    new DirectTaxChallanRepository(c.env.DB),
  );
}

directTaxReturnRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const filters = buildDirectTaxReturnListFilter({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: handler.organizationId(c),
      financialYearId:
        c.req.query("financialYearId") ?? null,
      returnType:
        c.req.query("returnType") ?? null,
      formCode:
        c.req.query("formCode") ?? null,
      status:
        c.req.query("status") ?? null,
      fromDate:
        c.req.query("fromDate") ?? null,
      toDate:
        c.req.query("toDate") ?? null,
    });

    const returns = await service(c).list(filters);

    return handler.ok({ returns });
  }),
);

directTaxReturnRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const body =
      await handler.json<Record<string, unknown>>(c);

    const input = validateCreateDirectTaxReturn({
      ...body,
      tenantId:
        body.tenantId ?? handler.tenantCode(c),
      financeTenantId:
        body.financeTenantId ??
        await handler.financeTenantId(c),
    });

    const returnRecord =
      await service(c).create(
        input,
        handler.userId(c),
      );

    return handler.created({
      return: returnRecord,
    });
  }),
);

directTaxReturnRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const returnRecord =
      await service(c).findById({
        tenantId: handler.tenantCode(c),
        financeTenantId:
          await handler.financeTenantId(c),
        id: handler.pathId(c, "id"),
      });

    return handler.ok({
      return: returnRecord,
    });
  }),
);

directTaxReturnRoutes.post("/:id/ready", async (c) =>
  handler.execute(async () => {
    const returnRecord =
      await service(c).markReady({
        tenantId: handler.tenantCode(c),
        financeTenantId:
          await handler.financeTenantId(c),
        id: handler.pathId(c, "id"),
        userId: handler.userId(c),
      });

    return handler.ok({
      return: returnRecord,
    });
  }),
);

directTaxReturnRoutes.post("/:id/file", async (c) =>
  handler.execute(async () => {
    const input =
      validateMarkDirectTaxReturnFiled(
        await handler.json(c),
      );

    const returnRecord =
      await service(c).markFiled({
        tenantId: handler.tenantCode(c),
        financeTenantId:
          await handler.financeTenantId(c),
        id: handler.pathId(c, "id"),
        userId: handler.userId(c),
        input,
      });

    return handler.ok({
      return: returnRecord,
    });
  }),
);

directTaxReturnRoutes.post("/:id/revise", async (c) =>
  handler.execute(async () => {
    const body =
      await c.req.json().catch(() => ({}));

    const returnRecord =
      await service(c).markRevised({
        tenantId: handler.tenantCode(c),
        financeTenantId:
          await handler.financeTenantId(c),
        id: handler.pathId(c, "id"),
        userId: handler.userId(c),
        remarks:
          typeof body.remarks === "string"
            ? body.remarks
            : null,
      });

    return handler.ok({
      return: returnRecord,
    });
  }),
);

directTaxReturnRoutes.post("/:id/cancel", async (c) =>
  handler.execute(async () => {
    const body =
      await c.req.json().catch(() => ({}));

    const returnRecord =
      await service(c).cancel({
        tenantId: handler.tenantCode(c),
        financeTenantId:
          await handler.financeTenantId(c),
        id: handler.pathId(c, "id"),
        userId: handler.userId(c),
        remarks:
          typeof body.remarks === "string"
            ? body.remarks
            : null,
      });

    return handler.ok({
      return: returnRecord,
    });
  }),
);