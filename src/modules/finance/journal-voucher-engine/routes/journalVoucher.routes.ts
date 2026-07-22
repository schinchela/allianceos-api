import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionImpactPreviewService,
  TransactionLifecycleGuardService,
  buildVoucherImpactInput,
} from "../../transaction-foundation";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";

import type {
  JournalVoucherListFilter,
} from "../entities";

import {
  JournalVoucherRepository,
} from "../repositories/journalVoucher.repository";

import {
  JournalVoucherService,
} from "../services/journalVoucher.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class JournalVoucherRoute extends BaseFinanceRoute {}

const handler = new JournalVoucherRoute();

export const journalVoucherRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): JournalVoucherService {
  return new JournalVoucherService(
    new JournalVoucherRepository(c.env.DB),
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

function listFilters(c: any): JournalVoucherListFilter {
  return {
    organizationId: organizationId(c),
    financialYearId: c.req.query("financialYearId") || null,
    fromDate: c.req.query("fromDate") || null,
    toDate: c.req.query("toDate") || null,
    accountId: null,
    partyId: c.req.query("partyId") || null,
    status:
      (c.req.query("status") as JournalVoucherListFilter["status"]) ||
      null,
  };
}

journalVoucherRoutes.get("/", async (c) =>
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

const createJournalVoucher = async (c: any) =>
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

journalVoucherRoutes.post("", createJournalVoucher);
journalVoucherRoutes.post("/", createJournalVoucher);

journalVoucherRoutes.post("/preview", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const impact =
      await new UnsavedTransactionPreviewService(
        c.env.DB,
      ).preview({
        transactionType: "JOURNAL",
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

journalVoucherRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const voucher = await service(c).get({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ voucher });
  }),
);

journalVoucherRoutes.put("/:id", async (c) =>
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

journalVoucherRoutes.post("/:id/validate", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const voucher = await service(c).validate({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: body.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
    });

    return handler.ok({ voucher });
  }),
);

journalVoucherRoutes.get("/:id/validation", async (c) =>
  handler.execute(async () => {
    const result = await service(c).calculateValidation({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ validation: result });
  }),
);


journalVoucherRoutes.post("/:id/preview", async (c) =>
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

      const lines = voucher.lines.map((line) => ({
        accountId: line.accountId,
        partyId: line.partyId,
        debitAmount: line.debit,
        creditAmount: line.credit,
        narration: line.narration,
        sourceLabel: "Journal line account",
      }));

      const partyMovements = voucher.lines
        .filter((line) => Boolean(line.partyId))
        .map((line) => ({
          partyId: String(line.partyId),
          movementAmount: line.debit - line.credit,
        }));

      const impact = await impactService(c).preview(
        handler.tenantCode(c),
        organizationId(c),
        buildVoucherImpactInput({
          documentType: "JOURNAL",
          currencyCode,
          grossAmount: voucher.totalDebit,
          netAmount: voucher.totalDebit,
          lines,
          partyMovements,
        }),
      );

    return handler.ok({ impact });
  }),
);

journalVoucherRoutes.post("/:id/post", async (c) =>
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
            "JOURNAL",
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

journalVoucherRoutes.post("/:id/cancel", async (c) =>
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
          "JOURNAL",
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
            "JOURNAL",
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

journalVoucherRoutes.post("/:id/reverse", async (c) =>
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
          "JOURNAL",
          "REVERSAL",
          input.remarks ?? input.reason,
        );

    const action =
      await lifecycleService(c)
        .beginAction({
          financeTenantId,
          organizationId:
            resolvedOrganizationId,
          transactionType:
            "JOURNAL",
          documentId:
            c.req.param("id"),
          actionType: "REVERSE",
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
          userId:
            handler.userId(c),
        });

    try {
      const voucher =
        await service(c).reverse({
          tenantId:
            handler.tenantCode(c),
          financeTenantId,
          organizationId:
            resolvedOrganizationId,
          id:
            c.req.param("id"),
          userId:
            handler.userId(c),
          input: {
            reason:
              input.remarks ??
              input.reason ??
              validatedReason.name,
            idempotencyKey:
              input.idempotencyKey ??
              null,
          },
        });

      await lifecycleService(c)
        .completeAction(
          action.actionId,
          voucher.postingRequestId,
          handler.userId(c),
        );

      return handler.ok({
        voucher,
        reasonCode: {
          code:
            validatedReason.code,
          name:
            validatedReason.name,
        },
        lifecycle: {
          idempotencyKey:
            action.idempotencyKey,
          replay:
            action.replay,
        },
      });
    } catch (error) {
      await lifecycleService(c)
        .failAction(
          action.actionId,
          error instanceof Error
            ? error.message
            : "Reversal failed.",
          handler.userId(c),
        );

      throw error;
    }
  }),
);
