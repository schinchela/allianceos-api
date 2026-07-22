import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionImpactPreviewService,
  TransactionLifecycleGuardService,
  buildVoucherImpactInput,
} from "../../transaction-foundation";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import type { ReceiptVoucherListFilter } from "../entities";
import { ReceiptVoucherRepository } from "../repositories/receiptVoucher.repository";
import { ReceiptVoucherService } from "../services/receiptVoucher.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ReceiptVoucherRoute extends BaseFinanceRoute {}

const handler = new ReceiptVoucherRoute();

export const receiptVoucherRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): ReceiptVoucherService {
  return new ReceiptVoucherService(
    new ReceiptVoucherRepository(c.env.DB),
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

function listFilters(c: any): ReceiptVoucherListFilter {
  return {
    organizationId: organizationId(c),
    financialYearId: c.req.query("financialYearId") || null,
    fromDate: c.req.query("fromDate") || null,
    toDate: c.req.query("toDate") || null,
    receiptMode: (c.req.query("receiptMode") as any) || null,
    status: (c.req.query("status") as any) || null,
    payerPartyId: c.req.query("payerPartyId") || null,
  };
}

receiptVoucherRoutes.get("/", async (c) =>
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

const createReceiptVoucher = async (c: any) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const voucher = await service(c).create({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      userId: handler.userId(c),
      input,
    });

    return handler.created({ voucher });
  });

receiptVoucherRoutes.post("", createReceiptVoucher);
receiptVoucherRoutes.post("/", createReceiptVoucher);

receiptVoucherRoutes.post("/preview", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const impact =
      await new UnsavedTransactionPreviewService(
        c.env.DB,
      ).preview({
        transactionType: "RECEIPT",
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

receiptVoucherRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const voucher = await service(c).get({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ voucher });
  }),
);

receiptVoucherRoutes.put("/:id", async (c) =>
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

receiptVoucherRoutes.post("/:id/validate", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const voucher = await service(c).validate({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: body.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
    });

    return handler.ok({ voucher });
  }),
);

receiptVoucherRoutes.get("/:id/validation", async (c) =>
  handler.execute(async () => {
    const validation = await service(c).calculateValidation({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ validation });
  }),
);


receiptVoucherRoutes.post("/:id/preview", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));
    const currencyCode =
      typeof body.currencyCode === "string"
        ? body.currencyCode
        : "INR";

    const resolvedOrganizationId =
      body.organizationId || organizationId(c);

    const voucher = await service(c).get({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: resolvedOrganizationId,
      id: c.req.param("id"),
    });

      const lines = [
        {
          accountId: voucher.receiptAccountId,
          partyId: voucher.payerPartyId,
          debitAmount: voucher.totalAmount,
          creditAmount: 0,
          narration: voucher.narration,
          sourceLabel: "Selected receipt settlement account",
        },
        ...voucher.lines.map((line) => ({
          accountId: line.incomeAccountId,
          partyId: line.partyId ?? voucher.payerPartyId,
          debitAmount: 0,
          creditAmount: line.amount,
          narration: line.narration,
          sourceLabel: "Selected receipt line account",
        })),
      ];

      const partyId =
        voucher.payerPartyId ??
        voucher.lines.find((line) => Boolean(line.partyId))?.partyId ??
        null;

      const impact = await impactService(c).preview(
        handler.tenantCode(c),
        resolvedOrganizationId,
        buildVoucherImpactInput({
          documentType: "RECEIPT",
          currencyCode,
          grossAmount: voucher.totalAmount,
          netAmount: voucher.totalAmount,
          lines,
          partyMovements: partyId
            ? [{
                partyId,
                movementAmount: -voucher.totalAmount,
              }]
            : [],
        }),
      );

    return handler.ok({ impact });
  }),
);

receiptVoucherRoutes.post("/:id/post", async (c) =>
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
            "RECEIPT",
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
      organizationId: input.organizationId || organizationId(c),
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

receiptVoucherRoutes.post("/:id/cancel", async (c) =>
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
          "RECEIPT",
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
            "RECEIPT",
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
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: input.organizationId || organizationId(c),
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