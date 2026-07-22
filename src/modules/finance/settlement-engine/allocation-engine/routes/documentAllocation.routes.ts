import { Hono } from "hono";

import { BaseFinanceRoute } from "../../../shared/base/BaseFinanceRoute";

import type {
  DocumentAllocationType,
} from "../entities";

import {
  DocumentAllocationRepository,
} from "../repositories";

import {
  DocumentAllocationService,
} from "../services";

import {
  SettlementAllocationService,
} from "../../services";

import type {
  SettlementCandidateDocument,
  SettlementManualMatchRequest,
  SettlementMatchingStrategy,
} from "../../matching-engine";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DocumentAllocationRoute extends BaseFinanceRoute {}

const handler = new DocumentAllocationRoute();

export const documentAllocationRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): DocumentAllocationService {
  return new DocumentAllocationService(
    new DocumentAllocationRepository(c.env.DB),
  );
}

function allocationService(
  c: any,
): SettlementAllocationService {
  return new SettlementAllocationService(c.env.DB);
}

function asMetadata(
  value: unknown,
): Record<string, unknown> | undefined {
  if (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  ) {
    return value as Record<string, unknown>;
  }

  return undefined;
}

function asStringOrNull(
  value: unknown,
): string | null {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : null;
}

function asCandidateDocuments(
  value: unknown,
): SettlementCandidateDocument[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((candidate) => {
    const row =
      typeof candidate === "object" &&
      candidate !== null &&
      !Array.isArray(candidate)
        ? candidate as Record<string, unknown>
        : {};

    return {
      documentType: String(row.documentType ?? ""),
      documentId: String(row.documentId ?? ""),
      documentLineId: asStringOrNull(row.documentLineId),

      documentNumber: asStringOrNull(row.documentNumber),
      documentDate: asStringOrNull(row.documentDate),
      dueDate: asStringOrNull(row.dueDate),
      referenceNumber: asStringOrNull(row.referenceNumber),

      partyId: asStringOrNull(row.partyId),
      accountId: asStringOrNull(row.accountId),
      currencyCode: asStringOrNull(row.currencyCode),

      outstandingAmount: Number(row.outstandingAmount ?? 0),
      priority:
        row.priority === undefined || row.priority === null
          ? null
          : Number(row.priority),

      metadata: asMetadata(row.metadata),
    };
  });
}

function asManualMatches(
  value: unknown,
): SettlementManualMatchRequest[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((match) => {
    const row =
      typeof match === "object" &&
      match !== null &&
      !Array.isArray(match)
        ? match as Record<string, unknown>
        : {};

    return {
      targetDocumentType: String(row.targetDocumentType ?? ""),
      targetDocumentId: String(row.targetDocumentId ?? ""),
      targetDocumentLineId:
        asStringOrNull(row.targetDocumentLineId),
      amount: Number(row.amount ?? 0),
      allocationReference:
        asStringOrNull(row.allocationReference),
      metadata: asMetadata(row.metadata),
    };
  });
}

documentAllocationRoutes.post("/match-allocate", async (c) =>
  handler.execute(async () => {
    const body = await handler.json<Record<string, unknown>>(c);

    const tenantId =
      String(body.tenantId ?? handler.tenantCode(c));

    const financeTenantId =
      String(
        body.financeTenantId ??
          await handler.financeTenantId(c),
      );

    const organizationId =
      String(
        body.organizationId ??
          handler.organizationId(c),
      );

    const result =
      await allocationService(c).allocate({
        matchingContext: {
          tenantId,
          financeTenantId,
          organizationId,

          financialYearId:
            asStringOrNull(body.financialYearId),

          settlementId:
            asStringOrNull(body.settlementId),

          sourceDocumentType:
            String(body.sourceDocumentType ?? ""),
          sourceDocumentId:
            String(body.sourceDocumentId ?? ""),
          sourceDocumentLineId:
            asStringOrNull(body.sourceDocumentLineId),

          sourceDocumentNumber:
            asStringOrNull(body.sourceDocumentNumber),
          sourceDocumentDate:
            asStringOrNull(body.sourceDocumentDate),
          sourceReferenceNumber:
            asStringOrNull(body.sourceReferenceNumber),

          partyId:
            asStringOrNull(body.partyId),
          accountId:
            asStringOrNull(body.accountId),
          currencyCode:
            asStringOrNull(body.currencyCode),

          remainingAmount:
            Number(body.remainingAmount ?? 0),

          strategy:
            String(
              body.strategy ?? "MANUAL",
            ) as SettlementMatchingStrategy,

          manualMatches:
            asManualMatches(body.manualMatches),

          candidateDocuments:
            asCandidateDocuments(body.candidateDocuments),

          metadata:
            asMetadata(body.metadata),
        },

        allocationTemplate: {
          tenantId,
          financeTenantId,
          organizationId,

          financialYearId:
            asStringOrNull(body.financialYearId),

          settlementId:
            asStringOrNull(body.settlementId),

          sourceDocumentType:
            String(body.sourceDocumentType ?? ""),
          sourceDocumentId:
            String(body.sourceDocumentId ?? ""),
          sourceDocumentLineId:
            asStringOrNull(body.sourceDocumentLineId),

          allocationType:
            String(
              body.allocationType ?? "MANUAL",
            ) as DocumentAllocationType,

          sourceBalanceBefore:
            Number(body.remainingAmount ?? 0),

          metadata: {
            ...(asMetadata(body.metadata) ?? {}),
            createdThrough:
              "settlement-allocation-service",
            matchingStrategy:
              String(body.strategy ?? "MANUAL"),
          },
        },

        userId:
          handler.userId(c),
      });

    return handler.created(result);
  }),
);

documentAllocationRoutes.get("/settlement/:settlementId", async (c) =>
  handler.execute(async () => {
    const allocations =
      await service(c).listBySettlement(
        handler.pathId(c, "settlementId"),
      );

    return handler.ok({ allocations });
  }),
);

documentAllocationRoutes.get("/source/:sourceDocumentType/:sourceDocumentId", async (c) =>
  handler.execute(async () => {
    const allocations =
      await service(c).listBySourceDocument({
        sourceDocumentType:
          handler.pathId(c, "sourceDocumentType"),
        sourceDocumentId:
          handler.pathId(c, "sourceDocumentId"),
      });

    return handler.ok({ allocations });
  }),
);

documentAllocationRoutes.get("/target/:targetDocumentType/:targetDocumentId", async (c) =>
  handler.execute(async () => {
    const allocations =
      await service(c).listByTargetDocument({
        targetDocumentType:
          handler.pathId(c, "targetDocumentType"),
        targetDocumentId:
          handler.pathId(c, "targetDocumentId"),
      });

    return handler.ok({ allocations });
  }),
);

documentAllocationRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const body = await handler.json<Record<string, unknown>>(c);

    const allocation =
      await service(c).create(
        {
          tenantId:
            String(body.tenantId ?? handler.tenantCode(c)),
          financeTenantId:
            String(
              body.financeTenantId ??
                await handler.financeTenantId(c),
            ),
          organizationId:
            String(
              body.organizationId ??
                handler.organizationId(c),
            ),
          financialYearId:
            asStringOrNull(body.financialYearId),

          settlementId:
            asStringOrNull(body.settlementId),

          sourceDocumentType:
            String(body.sourceDocumentType ?? ""),
          sourceDocumentId:
            String(body.sourceDocumentId ?? ""),
          sourceDocumentLineId:
            asStringOrNull(body.sourceDocumentLineId),

          targetDocumentType:
            String(body.targetDocumentType ?? ""),
          targetDocumentId:
            String(body.targetDocumentId ?? ""),
          targetDocumentLineId:
            asStringOrNull(body.targetDocumentLineId),

          allocationType:
            String(
              body.allocationType ?? "MANUAL",
            ) as DocumentAllocationType,

          allocatedAmount:
            Number(body.allocatedAmount ?? 0),

          sourceBalanceBefore:
            Number(body.sourceBalanceBefore ?? 0),
          targetBalanceBefore:
            Number(body.targetBalanceBefore ?? 0),

          allocationReference:
            asStringOrNull(body.allocationReference),

          metadata:
            asMetadata(body.metadata),
        },
        handler.userId(c),
      );

    return handler.created({ allocation });
  }),
);

documentAllocationRoutes.post("/:allocationId/reverse", async (c) =>
  handler.execute(async () => {
    const body = await c.req.json().catch(() => ({}));

    const allocation =
      await service(c).reverse(
        {
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          allocationId:
            handler.pathId(c, "allocationId"),
          reason:
            asStringOrNull(body.reason),
          metadata:
            asMetadata(body.metadata),
        },
        handler.userId(c),
      );

    return handler.ok({ allocation });
  }),
);