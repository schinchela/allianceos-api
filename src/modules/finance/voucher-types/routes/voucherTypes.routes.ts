import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { VoucherTypesService } from "../services/voucherTypes.service";
import {
  validateCreateVoucherTypeDto,
  validateUpdateVoucherTypeDto,
} from "../validators/voucherTypes.validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class VoucherTypesRoute extends BaseFinanceRoute {}

const handler = new VoucherTypesRoute();

export const voucherTypesRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function financeTenantId(c: any) {
  return c.req.header("x-finance-tenant-id") || c.req.query("financeTenantId") || "";
}

function requiredUserId(c: any) {
  return handler.userId(c) || "SYSTEM";
}

voucherTypesRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);

    const voucherTypes = await service.listVoucherTypes({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      status: c.req.query("status") || undefined,
    });

    return handler.ok({ voucherTypes });
  }),
);

voucherTypesRoutes.get("/:voucherTypeId", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);

    const voucherType = await service.getVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      voucherTypeId: handler.pathId(c, "voucherTypeId"),
    });

    return handler.ok({ voucherType });
  }),
);

voucherTypesRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);
    const dto = validateCreateVoucherTypeDto(await handler.json(c));

    const voucherType = await service.createVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      userId: requiredUserId(c),
      dto,
    });

    return handler.created({ voucherType });
  }),
);

voucherTypesRoutes.put("/:voucherTypeId", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);
    const dto = validateUpdateVoucherTypeDto(await handler.json(c));

    const voucherType = await service.updateVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      voucherTypeId: handler.pathId(c, "voucherTypeId"),
      userId: requiredUserId(c),
      dto,
    });

    return handler.ok({ voucherType });
  }),
);

voucherTypesRoutes.delete("/:voucherTypeId", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);

    await service.deleteVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      voucherTypeId: handler.pathId(c, "voucherTypeId"),
    });

    return handler.deleted();
  }),
);

voucherTypesRoutes.post("/:voucherTypeId/activate", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);

    const voucherType = await service.activateVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      voucherTypeId: handler.pathId(c, "voucherTypeId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ voucherType });
  }),
);

voucherTypesRoutes.post("/:voucherTypeId/deactivate", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);

    const voucherType = await service.deactivateVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      voucherTypeId: handler.pathId(c, "voucherTypeId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ voucherType });
  }),
);

voucherTypesRoutes.post("/:voucherTypeId/archive", async (c) =>
  handler.execute(async () => {
    const service = new VoucherTypesService(c.env.DB);

    const voucherType = await service.archiveVoucherType({
      tenantId: handler.tenantCode(c),
      financeTenantId: financeTenantId(c),
      organizationId: handler.organizationId(c),
      voucherTypeId: handler.pathId(c, "voucherTypeId"),
      userId: requiredUserId(c),
    });

    return handler.ok({ voucherType });
  }),
);