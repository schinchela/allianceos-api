import { Hono } from "hono";

import {
  UnsavedTransactionPreviewService,
  TransactionImpactPreviewService,
  TransactionLifecycleGuardService,
  buildVoucherImpactInput,
} from "../../transaction-foundation";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import type { DebitNoteListFilter } from "../entities";
import { DebitNoteRepository } from "../repositories/debitNote.repository";
import { DebitNoteService } from "../services/debitNote.service";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DebitNoteRoute extends BaseFinanceRoute {}

const handler = new DebitNoteRoute();

export const debitNoteRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): DebitNoteService {
  return new DebitNoteService(
    new DebitNoteRepository(c.env.DB),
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

function listFilters(c: any): DebitNoteListFilter {
  return {
    organizationId: organizationId(c),
    financialYearId: c.req.query("financialYearId") || null,
    fromDate: c.req.query("fromDate") || null,
    toDate: c.req.query("toDate") || null,
    status: (c.req.query("status") as DebitNoteListFilter["status"]) || null,
    partyId: c.req.query("partyId") || null,
    debitAccountId: c.req.query("debitAccountId") || null,
  };
}

debitNoteRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const filters = listFilters(c);

    const notes = await service(c).list({
      financeTenantId: await handler.financeTenantId(c),
      organizationId: filters.organizationId,
      filters,
    });

    return handler.ok({ notes });
  }),
);

debitNoteRoutes.on("POST", ["", "/"], async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const note = await service(c).create({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      userId: handler.userId(c),
      input,
    });

    return handler.created({ note });
  }),
);

debitNoteRoutes.post("/preview", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const impact =
      await new UnsavedTransactionPreviewService(
        c.env.DB,
      ).preview({
        transactionType: "DEBIT_NOTE",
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

debitNoteRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const note = await service(c).get({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ note });
  }),
);

debitNoteRoutes.put("/:id", async (c) =>
  handler.execute(async () => {
    const input = await c.req.json();

    const note = await service(c).update({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: input.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
      input,
    });

    return handler.ok({ note });
  }),
);

debitNoteRoutes.post("/:id/validate", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const note = await service(c).validate({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: body.organizationId || organizationId(c),
      id: c.req.param("id"),
      userId: handler.userId(c),
    });

    return handler.ok({ note });
  }),
);

debitNoteRoutes.get("/:id/validation", async (c) =>
  handler.execute(async () => {
    const validation = await service(c).calculateValidation({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: organizationId(c),
      id: c.req.param("id"),
    });

    return handler.ok({ validation });
  }),
);


debitNoteRoutes.post("/:id/preview", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));
    const currencyCode =
      typeof body.currencyCode === "string"
        ? body.currencyCode
        : "INR";

    const resolvedOrganizationId =
      body.organizationId || organizationId(c);

    const note = await service(c).get({
      tenantId: handler.tenantCode(c),
      financeTenantId: await handler.financeTenantId(c),
      organizationId: resolvedOrganizationId,
      id: c.req.param("id"),
    });

      const taxAmount = note.lines.reduce(
        (sum, line) => sum + Number(line.taxAmount || 0),
        0,
      );

      const lines = [
        {
          accountId: note.debitAccountId,
          partyId: note.partyId,
          debitAmount: note.totalAmount,
          creditAmount: 0,
          narration: note.narration,
          sourceLabel: "Selected debit-note control account",
        },
        ...note.lines.map((line) => ({
          accountId: line.creditAccountId,
          partyId: line.partyId ?? note.partyId,
          debitAmount: 0,
          creditAmount: line.grossAmount || line.amount,
          narration: line.narration,
          sourceLabel: "Selected debit-note line account",
        })),
      ];

      const impact = await impactService(c).preview(
        handler.tenantCode(c),
        resolvedOrganizationId,
        buildVoucherImpactInput({
          documentType: "DEBIT_NOTE",
          currencyCode,
          grossAmount: note.totalAmount,
          taxableAmount: note.totalAmount - taxAmount,
          taxAmount,
          netAmount: note.totalAmount,
          lines,
          partyMovements: note.partyId
            ? [{
                partyId: note.partyId,
                movementAmount: note.totalAmount,
              }]
            : [],
        }),
      );

    return handler.ok({ impact });
  }),
);

debitNoteRoutes.post("/:id/post", async (c) =>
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
            "DEBIT_NOTE",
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

debitNoteRoutes.post("/:id/cancel", async (c) =>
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
          "DEBIT_NOTE",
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
            "DEBIT_NOTE",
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
      const note =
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
          note.debitNoteNumber ??
            note.id ??
            null,
          handler.userId(c),
        );

      return handler.ok({
        note,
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