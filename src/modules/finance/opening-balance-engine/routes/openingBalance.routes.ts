import { Hono } from "hono";

import { TransactionLifecycleGuardService } from "../../transaction-foundation";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { OpeningBalanceRepository } from "../repositories/openingBalance.repository";
import { OpeningBalanceService } from "../services/openingBalance.service";
import {
  validateCreateBatchDto,
  validateCreateLineDto,
  validateUpdateBatchDto,
  validateUpdateLineDto,
} from "../validators/openingBalance.validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class OpeningBalanceRoute extends BaseFinanceRoute {}

const handler = new OpeningBalanceRoute();

export const openingBalanceRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): OpeningBalanceService {
  return new OpeningBalanceService(
    new OpeningBalanceRepository(c.env.DB),
  );
}

function lifecycleService(
  c: any,
): TransactionLifecycleGuardService {
  return new TransactionLifecycleGuardService(
    c.env.DB,
  );
}

openingBalanceRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const batches = await service(c).listBatches(
      handler.tenantCode(c),
      handler.organizationId(c),
    );

    return handler.ok({ batches });
  }),
);

openingBalanceRoutes.get("/:batchId", async (c) =>
  handler.execute(async () => {
    const result = await service(c).getBatch(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "batchId"),
    );

    return handler.ok(result);
  }),
);

openingBalanceRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const dto = validateCreateBatchDto(
      await handler.json(c),
    );

    const batch = await service(c).createBatch({
      tenantId: handler.tenantCode(c),
      organizationId: dto.organizationId,
      financialYearId: dto.financialYearId,
      batchNumber: dto.batchNumber,
      openingDate: dto.openingDate,
      remarks: dto.remarks,
      userId: handler.userId(c),
    });

    return handler.created({ batch });
  }),
);

openingBalanceRoutes.put("/:batchId", async (c) =>
  handler.execute(async () => {
    const dto = validateUpdateBatchDto(
      await handler.json(c),
    );

    const batch = await service(c).updateBatch({
      tenantId: handler.tenantCode(c),
      organizationId: handler.organizationId(c),
      batchId: handler.pathId(c, "batchId"),
      openingDate: dto.openingDate,
      remarks: dto.remarks,
      userId: handler.userId(c),
    });

    return handler.ok({ batch });
  }),
);

openingBalanceRoutes.delete("/:batchId", async (c) =>
  handler.execute(async () => {
    await service(c).deleteDraftBatch(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "batchId"),
      handler.userId(c),
    );

    return handler.deleted();
  }),
);

openingBalanceRoutes.get("/:batchId/lines", async (c) =>
  handler.execute(async () => {
    const result = await service(c).getBatch(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "batchId"),
    );

    return handler.ok({ lines: result.lines });
  }),
);

openingBalanceRoutes.post("/:batchId/lines", async (c) =>
  handler.execute(async () => {
    const dto = validateCreateLineDto(
      await handler.json(c),
    );

    const lines = await service(c).addLine({
      tenantId: handler.tenantCode(c),
      organizationId: handler.organizationId(c),
      batchId: handler.pathId(c, "batchId"),
      accountId: dto.accountId,
      partyId: dto.partyId,
      debit: dto.debit,
      credit: dto.credit,
      remarks: dto.remarks,
      userId: handler.userId(c),
    });

    return handler.created({ lines });
  }),
);

openingBalanceRoutes.put("/:batchId/lines/:lineId", async (c) =>
  handler.execute(async () => {
    const dto = validateUpdateLineDto(
      await handler.json(c),
    );

    const lines = await service(c).updateLine({
      tenantId: handler.tenantCode(c),
      organizationId: handler.organizationId(c),
      batchId: handler.pathId(c, "batchId"),
      lineId: handler.pathId(c, "lineId"),
      accountId: dto.accountId,
      partyId: dto.partyId,
      debit: dto.debit,
      credit: dto.credit,
      remarks: dto.remarks,
      userId: handler.userId(c),
    });

    return handler.ok({ lines });
  }),
);

openingBalanceRoutes.delete("/:batchId/lines/:lineId", async (c) =>
  handler.execute(async () => {
    const lines = await service(c).deleteLine(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "batchId"),
      handler.pathId(c, "lineId"),
      handler.userId(c),
    );

    return handler.ok({ lines });
  }),
);


openingBalanceRoutes.get("/:batchId/events", async (c) =>
  handler.execute(async () => {
    const events = await service(c).listEvents(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "batchId"),
    );

    return handler.ok({ events });
  }),
);

openingBalanceRoutes.post("/:batchId/preview", async (c) =>
  handler.execute(async () => handler.ok({ preview: await service(c).previewBatch(handler.tenantCode(c), handler.organizationId(c), handler.pathId(c, "batchId")) })),
);

openingBalanceRoutes.post("/:batchId/validate", async (c) =>
  handler.execute(async () => {
    const batch = await service(c).validateBatch(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "batchId"),
      handler.userId(c),
    );

    return handler.ok({ batch });
  }),
);

openingBalanceRoutes.post("/:batchId/post", async (c) =>
  handler.execute(async () => {
    const input =
      await c.req
        .json()
        .catch(() => ({}));

    const financeTenantId =
      await handler.financeTenantId(c);

    const resolvedOrganizationId =
      handler.organizationId(c);

    const batchId =
      handler.pathId(c, "batchId");

    const current =
      await service(c).getBatch(
        handler.tenantCode(c),
        resolvedOrganizationId,
        batchId,
      );

    lifecycleService(c)
      .assertExpectedVersion(
        current.batch.version,
        input.expectedVersion,
      );

    const action =
      await lifecycleService(c)
        .beginAction({
          financeTenantId,
          organizationId:
            resolvedOrganizationId,
          transactionType:
            "OPENING_BALANCE",
          documentId: batchId,
          actionType: "POST",
          idempotencyKey:
            typeof input.idempotencyKey ===
              "string"
              ? input.idempotencyKey
              : null,
          userId: handler.userId(c),
        });

    try {
      const result =
        await service(c).postBatch(
          handler.tenantCode(c),
          financeTenantId,
          resolvedOrganizationId,
          batchId,
          handler.userId(c),
        );

      await lifecycleService(c)
        .completeAction(
          action.actionId,
          result.document.id,
          handler.userId(c),
        );

      return handler.ok({
        batch: result.document,
        frameworkExecution:
          result.frameworkExecution,
        metadata: result.metadata,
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
            : "Opening balance posting failed.",
          handler.userId(c),
        );

      throw error;
    }
  }),
);