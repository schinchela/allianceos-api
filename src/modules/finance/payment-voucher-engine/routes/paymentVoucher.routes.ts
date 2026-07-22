import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionImpactPreviewService,
  TransactionLifecycleGuardService,
  buildVoucherImpactInput,
} from "../../transaction-foundation";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import type { PaymentVoucherListFilter } from "../entities";
import { PaymentVoucherRepository } from "../repositories/paymentVoucher.repository";
import { PaymentVoucherService } from "../services/paymentVoucher.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class PaymentVoucherRoute extends BaseFinanceRoute {}

const handler = new PaymentVoucherRoute();

export const paymentVoucherRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): PaymentVoucherService {
  return new PaymentVoucherService(
    new PaymentVoucherRepository(c.env.DB),
  );
}

function impactService(c: any): TransactionImpactPreviewService {
  return new TransactionImpactPreviewService(c.env.DB);
}

function lifecycleService(
  c: any,
): TransactionLifecycleGuardService {
  return new TransactionLifecycleGuardService(
    c.env.DB,
  );
}

function organizationId(c: any): string {
  return String(c.req.query("organizationId") || "").trim();
}

function listFilters(c: any): PaymentVoucherListFilter {
  return {
    organizationId: organizationId(c),
    financialYearId: c.req.query("financialYearId") || null,
    fromDate: c.req.query("fromDate") || null,
    toDate: c.req.query("toDate") || null,
    paymentMode: (c.req.query("paymentMode") as any) || null,
    status: (c.req.query("status") as any) || null,
    payeePartyId: c.req.query("payeePartyId") || null,
  };
}

paymentVoucherRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const filters = listFilters(c);

    const vouchers = await service(c).list({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: filters.organizationId,
      filters,
    });

    return handler.ok({ vouchers });
  }),
);

paymentVoucherRoutes.post("", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const voucher = await service(c).create({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      userId: handler.userId(c),
      input,
    });

    return handler.created({ voucher });
  }),
);

paymentVoucherRoutes.post("/preview", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const impact =
      await new UnsavedTransactionPreviewService(
        c.env.DB,
      ).preview({
        transactionType: "PAYMENT",
        tenantId: handler.tenantCode(c),
        financeTenantId:
          await handler.financeTenantId(c),
        organizationId:
          input.organizationId ||
          organizationId(c),
        input,
      });

    return handler.ok({ impact });
  }),
);

paymentVoucherRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const voucher = await service(c).get({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ voucher });
  }),
);

paymentVoucherRoutes.put("/:id", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const voucher = await service(c).update({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: input.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
      input,
    });

    return handler.ok({ voucher });
  }),
);

paymentVoucherRoutes.post("/:id/validate", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const voucher = await service(c).validate({
      financeTenantId: await handler.financeTenantId(c),
      tenantId: handler.tenantCode(c),
      organizationId: body.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
    });

    return handler.ok({ voucher });
  }),
);

paymentVoucherRoutes.get("/:id/validation", async (c) =>
  handler.execute(async () => {
    const validation = await service(c).calculateValidation({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ validation });
  }),
);


paymentVoucherRoutes.post("/:id/preview", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));
    const currencyCode =
      typeof body.currencyCode === "string"
        ? body.currencyCode
        : "INR";

    const voucher = await service(c).get({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: body.organizationId || organizationId(c),
      id: c.req.param("id"),
    });

      const lines = [
        ...voucher.lines.map((line) => ({
          accountId: line.expenseAccountId,
          partyId: line.partyId ?? voucher.payeePartyId,
          debitAmount: line.amount,
          creditAmount: 0,
          narration: line.narration,
          sourceLabel: "Selected payment line account",
        })),
        {
          accountId: voucher.paymentAccountId,
          partyId: voucher.payeePartyId,
          debitAmount: 0,
          creditAmount: voucher.totalAmount,
          narration: voucher.narration,
          sourceLabel: "Selected payment settlement account",
        },
      ];

      const partyId =
        voucher.payeePartyId ??
        voucher.lines.find((line) => Boolean(line.partyId))?.partyId ??
        null;

      const impact = await impactService(c).preview(
        handler.tenantCode(c),
        organizationId(c),
        buildVoucherImpactInput({
          documentType: "PAYMENT",
          currencyCode,
          grossAmount: voucher.totalAmount,
          netAmount: voucher.totalAmount,
          lines,
          partyMovements: partyId
            ? [{
                partyId,
                movementAmount: voucher.totalAmount,
              }]
            : [],
        }),
      );

    return handler.ok({ impact });
  }),
);

paymentVoucherRoutes.post("/:id/post", async (c) =>
  handler.execute(async () => {
    const input =
      await c.req
        .json()
        .catch(() => ({}));

    const financeTenantId =
      await handler.financeTenantId(c);

    const resolvedOrganizationId =
      input.organizationId ||
      organizationId(c);


    const action =
      await lifecycleService(c)
        .beginAction({
          financeTenantId,
          organizationId:
            resolvedOrganizationId,
          transactionType:
            "PAYMENT",
          documentId:
            c.req.param("id"),
          actionType: "POST",
          idempotencyKey:
            typeof input.idempotencyKey ===
              "string"
              ? input.idempotencyKey
              : null,
          userId: handler.userId(c),
        });

    try {
      const execution =
        await service(c).post({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId:
        input.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
      input,      });

      const reference =
        typeof execution === "object" &&
        execution &&
        "document" in execution
          ? String(
              (execution as any)
                .document
                ?.postingRequestId ??
              (execution as any)
                .document
                ?.voucherNumber ??
              "",
            ) || null
          : null;

      await lifecycleService(c)
        .completeAction(
          action.actionId,
          reference,
          handler.userId(c),
        );

      return handler.ok({
        ...execution,
        lifecycle: {
          idempotencyKey:
            action.idempotencyKey,
          replay: action.replay,
        },
      });
    } catch (error) {
      await lifecycleService(c)
        .failAction(
          action.actionId,
          error instanceof Error
            ? error.message
            : "Posting failed.",
          handler.userId(c),
        );

      throw error;
    }
  }),
);

paymentVoucherRoutes.post("/:id/cancel", async (c) =>
  handler.execute(async () => {
    const input =
      await c.req.json();

    const financeTenantId =
      await handler.financeTenantId(c);

    const resolvedOrganizationId =
      input.organizationId ||
      organizationId(c);


    const validatedReason =
      await lifecycleService(c)
        .validateReasonCode(
          financeTenantId,
          resolvedOrganizationId,
          input.reasonCodeId,
          "PAYMENT",
          "CANCELLATION",
          input.remarks ?? input.reason,
        );

    const action =
      await lifecycleService(c)
        .beginAction({
          financeTenantId,
          organizationId:
            resolvedOrganizationId,
          transactionType:
            "PAYMENT",
          documentId:
            c.req.param("id"),
          actionType: "CANCEL",
          idempotencyKey:
            typeof input.idempotencyKey ===
              "string"
              ? input.idempotencyKey
              : null,
          reasonCodeId:
            validatedReason.id,
          remarks:
            typeof input.remarks ===
              "string"
              ? input.remarks
              : null,
          userId: handler.userId(c),
        });

    try {
      const voucher =
        await service(c).cancel({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: input.organizationId || organizationId(c),
      tenantId: handler.tenantCode(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
      input,      });

      await lifecycleService(c)
        .completeAction(
          action.actionId,
          voucher.voucherNumber ??
            voucher.id ??
            null,
          handler.userId(c),
        );

      return handler.ok({
        voucher,
        reasonCode: {
          code: validatedReason.code,
          name: validatedReason.name,
        },
        lifecycle: {
          idempotencyKey:
            action.idempotencyKey,
          replay: action.replay,
        },
      });
    } catch (error) {
      await lifecycleService(c)
        .failAction(
          action.actionId,
          error instanceof Error
            ? error.message
            : "Cancellation failed.",
          handler.userId(c),
        );

      throw error;
    }
  }),
);