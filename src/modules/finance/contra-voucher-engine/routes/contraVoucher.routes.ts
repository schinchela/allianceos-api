import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionImpactPreviewService,
  TransactionLifecycleGuardService,
  buildVoucherImpactInput,
} from "../../transaction-foundation";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";

import type {
  ContraVoucherListFilter,
} from "../entities";

import {
  ContraVoucherRepository,
} from "../repositories/contraVoucher.repository";

import {
  ContraVoucherService,
} from "../services/contraVoucher.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ContraVoucherRoute extends BaseFinanceRoute {}

const handler = new ContraVoucherRoute();

export const contraVoucherRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): ContraVoucherService {
  return new ContraVoucherService(
    new ContraVoucherRepository(c.env.DB),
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

function listFilters(c: any): ContraVoucherListFilter {
  return {
    organizationId: organizationId(c),
    financialYearId: c.req.query("financialYearId") || null,
    fromDate: c.req.query("fromDate") || null,
    toDate: c.req.query("toDate") || null,
    transferMode:
      (c.req.query("transferMode") as ContraVoucherListFilter["transferMode"]) ||
      null,
    status:
      (c.req.query("status") as ContraVoucherListFilter["status"]) ||
      null,
    fromAccountId: c.req.query("fromAccountId") || null,
    toAccountId: c.req.query("toAccountId") || null,
  };
}

contraVoucherRoutes.get("/", async (c) =>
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

const createContraVoucher = async (c: any) =>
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

contraVoucherRoutes.post("", createContraVoucher);
contraVoucherRoutes.post("/", createContraVoucher);

contraVoucherRoutes.post("/preview", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const impact =
      await new UnsavedTransactionPreviewService(
        c.env.DB,
      ).preview({
        transactionType: "CONTRA",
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

contraVoucherRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const voucher = await service(c).get({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ voucher });
  }),
);

contraVoucherRoutes.put("/:id", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const voucher = await service(c).update({
      financeTenantId: await handler.financeTenantId(c),
      tenantId: handler.tenantCode(c),
      organizationId: input.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
      input,
    });

    return handler.ok({ voucher });
  }),
);

contraVoucherRoutes.post("/:id/validate", async (c) =>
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

contraVoucherRoutes.get("/:id/validation", async (c) =>
  handler.execute(async () => {
    const validation = await service(c).calculateValidation({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ validation });
  }),
);


contraVoucherRoutes.post("/:id/preview", async (c) =>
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

      const impact = await impactService(c).preview(
        handler.tenantCode(c),
        organizationId(c),
        buildVoucherImpactInput({
          documentType: "CONTRA",
          currencyCode,
          grossAmount: voucher.amount,
          netAmount: voucher.amount,
          lines: [
            {
              accountId: voucher.toAccountId,
              debitAmount: voucher.amount,
              creditAmount: 0,
              narration: voucher.narration,
              sourceLabel: "Destination cash or bank account",
            },
            {
              accountId: voucher.fromAccountId,
              debitAmount: 0,
              creditAmount: voucher.amount,
              narration: voucher.narration,
              sourceLabel: "Source cash or bank account",
            },
          ],
        }),
      );

    return handler.ok({ impact });
  }),
);

contraVoucherRoutes.post("/:id/post", async (c) =>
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
            "CONTRA",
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

contraVoucherRoutes.post("/:id/cancel", async (c) =>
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
          "CONTRA",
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
            "CONTRA",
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
      tenantId: handler.tenantCode(c),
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