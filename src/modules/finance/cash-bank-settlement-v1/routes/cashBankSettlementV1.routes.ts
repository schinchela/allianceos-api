import { Hono } from "hono";
import {
  BaseFinanceRoute,
} from "../../shared/base/BaseFinanceRoute";
import {
  CashBankSettlementV1Service,
  type CashBankVoucherType,
} from "../services/cashBankSettlementV1.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class CashBankSettlementV1Route extends BaseFinanceRoute {}
const handler = new CashBankSettlementV1Route();

export const cashBankSettlementV1Routes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any) {
  return new CashBankSettlementV1Service(c.env.DB);
}

async function context(c: any) {
  return {
    tenantId: handler.tenantCode(c),
    financeTenantId: await handler.financeTenantId(c),
    organizationId: handler.organizationId(c),
    userId: handler.userId(c),
  };
}

cashBankSettlementV1Routes.get("/summary", async (c) =>
  handler.execute(async () =>
    handler.ok({
      summary: await service(c).summary(await context(c)),
    }),
  ),
);

cashBankSettlementV1Routes.get("/unallocated", async (c) =>
  handler.execute(async () =>
    handler.ok({
      settlements: await service(c).unallocated(await context(c)),
    }),
  ),
);

cashBankSettlementV1Routes.get("/activity", async (c) =>
  handler.execute(async () => {
    const rawLimit = Number(c.req.query("limit") ?? 50);
    return handler.ok({
      activity: await service(c).recentActivity(
        await context(c),
        Number.isFinite(rawLimit) ? rawLimit : 50,
      ),
    });
  }),
);

cashBankSettlementV1Routes.post(
  "/:voucherType/:voucherId/reverse",
  async (c) =>
    handler.execute(async () => {
      const voucherType = c.req.param("voucherType").toUpperCase();
      if (!["RECEIPT", "PAYMENT", "CONTRA"].includes(voucherType)) {
        handler.validation({
          voucherType: "voucherType must be RECEIPT, PAYMENT or CONTRA.",
        });
      }

      const body = await handler.json<{
        reason?: string;
        idempotencyKey?: string;
      }>(c);

      const headerKey =
        c.req.header("Idempotency-Key") ??
        c.req.header("X-Idempotency-Key") ??
        "";

      const result = await service(c).reverseVoucher({
        context: await context(c),
        voucherType: voucherType as CashBankVoucherType,
        voucherId: c.req.param("voucherId"),
        reason: String(body.reason ?? ""),
        idempotencyKey: String(body.idempotencyKey ?? headerKey),
      });

      return handler.ok(result);
    }),
);
