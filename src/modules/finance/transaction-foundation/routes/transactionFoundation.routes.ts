import { Hono } from "hono";
import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import type {
  AccountLookupPurpose,
  SettlementDirection,
} from "../entities/transactionFoundation.types";
import { ReferenceResolutionService } from "../services/referenceResolution.service";
import { TransactionImpactPreviewService } from "../services/transactionImpactPreview.service";
import { TransactionStatutorySnapshotService } from "../services/transactionStatutorySnapshot.service";

import type {
  TransactionStatutorySnapshotDocumentType,
} from "../entities/transactionStatutorySnapshot.types";
import {
  validatePreviewInput,
  validateResolveAccountInput,
} from "../validators/transactionFoundation.validators";

type Bindings = { DB: D1Database };
type Variables = { tenantId?: string; userId?: string };

export const transactionFoundationRoutes = new Hono<{
  Bindings: Bindings;
  Variables: Variables;
}>();

const route = new (class extends BaseFinanceRoute {})();

function limit(value: string | undefined): number {
  if (!value) return 50;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 100) {
    throw new FinanceValidationError({ limit: "Must be an integer between 1 and 100." });
  }
  return parsed;
}

function enumValue<T extends string>(
  value: string | undefined,
  field: string,
  allowed: readonly T[],
  fallback: T | null = null,
): T | null {
  if (!value) return fallback;
  const normalized = value.trim().toUpperCase() as T;
  if (!allowed.includes(normalized)) {
    throw new FinanceValidationError({ [field]: `Must be ${allowed.join(", ")}.` });
  }
  return normalized;
}

const ACCOUNT_PURPOSES: readonly AccountLookupPurpose[] = [
  "ANY",
  "MANUAL_POSTING",
  "RECEIVABLE_CONTROL",
  "PAYABLE_CONTROL",
  "ADVANCE_RECEIVED",
  "ADVANCE_PAID",
  "CASH_OR_BANK",
  "INCOME",
  "EXPENSE",
  "ASSET",
  "LIABILITY",
];
const DIRECTIONS: readonly SettlementDirection[] = ["INBOUND", "OUTBOUND", "BOTH"];
const PARTY_KINDS = ["ORGANIZATION", "INDIVIDUAL"] as const;

transactionFoundationRoutes.get("/lookups/parties", async (c) =>
  route.execute(async () =>
    route.ok({
      parties: await new ReferenceResolutionService(c.env.DB).listParties(
        route.tenantCode(c),
        route.organizationId(c),
        {
          search: c.req.query("search")?.trim() || null,
          partyKind: enumValue(
            c.req.query("partyKind"),
            "partyKind",
            PARTY_KINDS,
          ),
          limit: limit(c.req.query("limit")),
        },
      ),
    }),
  ),
);

transactionFoundationRoutes.get("/lookups/accounts", async (c) =>
  route.execute(async () =>
    route.ok({
      accounts: await new ReferenceResolutionService(c.env.DB).listAccounts(
        route.tenantCode(c),
        route.organizationId(c),
        {
          search: c.req.query("search")?.trim() || null,
          purpose:
            enumValue(
              c.req.query("purpose"),
              "purpose",
              ACCOUNT_PURPOSES,
              "MANUAL_POSTING",
            ) ?? "MANUAL_POSTING",
          limit: limit(c.req.query("limit")),
        },
      ),
    }),
  ),
);

transactionFoundationRoutes.get("/lookups/settlement-accounts", async (c) =>
  route.execute(async () =>
    route.ok({
      settlementAccounts: await new ReferenceResolutionService(
        c.env.DB,
      ).listSettlementAccounts(
        route.tenantCode(c),
        route.organizationId(c),
        {
          search: c.req.query("search")?.trim() || null,
          direction: enumValue(
            c.req.query("direction"),
            "direction",
            DIRECTIONS,
          ),
          currencyCode: c.req.query("currencyCode")?.trim().toUpperCase() || null,
          limit: limit(c.req.query("limit")),
        },
      ),
    }),
  ),
);

transactionFoundationRoutes.post("/resolve-account", async (c) =>
  route.execute(async () =>
    route.ok({
      resolution: await new ReferenceResolutionService(
        c.env.DB,
      ).resolveConfiguredAccount(
        route.tenantCode(c),
        route.organizationId(c),
        validateResolveAccountInput(
          await route.json<Record<string, unknown>>(c),
        ),
      ),
    }),
  ),
);

transactionFoundationRoutes.post("/preview", async (c) =>
  route.execute(async () =>
    route.ok({
      preview: await new TransactionImpactPreviewService(c.env.DB).preview(
        route.tenantCode(c),
        route.organizationId(c),
        validatePreviewInput(await route.json<Record<string, unknown>>(c)),
      ),
    }),
  ),
);


const STATUTORY_DOCUMENT_TYPES:
  readonly TransactionStatutorySnapshotDocumentType[] = [
    "SALES_INVOICE",
    "TAX_DEBIT_NOTE",
    "TAX_CREDIT_NOTE",
  ];

function requiredValue(
  value: string | undefined,
  field: string,
): string {
  const normalized = value?.trim() ?? "";

  if (!normalized) {
    throw new FinanceValidationError({
      [field]: "Is required.",
    });
  }

  return normalized;
}

function parseStatutoryDocumentType(
  value: string | undefined,
): TransactionStatutorySnapshotDocumentType {
  const normalized = requiredValue(
    value,
    "documentType",
  ).toUpperCase() as TransactionStatutorySnapshotDocumentType;

  if (!STATUTORY_DOCUMENT_TYPES.includes(normalized)) {
    throw new FinanceValidationError({
      documentType:
        `Must be ${STATUTORY_DOCUMENT_TYPES.join(", ")}.`,
    });
  }

  return normalized;
}

transactionFoundationRoutes.get(
  "/statutory-snapshots",
  async (c) =>
    route.execute(async () =>
      route.ok({
        snapshots:
          await new TransactionStatutorySnapshotService(
            c.env.DB,
          ).listHistoryForDocument({
            tenantId: route.tenantCode(c),
            financeTenantId: requiredValue(
              c.req.query("financeTenantId"),
              "financeTenantId",
            ),
            organizationId: route.organizationId(c),
            documentType: parseStatutoryDocumentType(
              c.req.query("documentType"),
            ),
            documentId: requiredValue(
              c.req.query("documentId"),
              "documentId",
            ),
          }),
      }),
    ),
);

transactionFoundationRoutes.post(
  "/statutory-snapshots/reverse",
  async (c) =>
    route.execute(async () => {
      const body = await route.json<{
        financeTenantId?: string;
        documentType?: string;
        documentId?: string;
        reason?: string;
      }>(c);

      return route.ok({
        snapshots:
          await new TransactionStatutorySnapshotService(
            c.env.DB,
          ).reverseActiveSnapshots({
            tenantId: route.tenantCode(c),
            financeTenantId: requiredValue(
              body.financeTenantId,
              "financeTenantId",
            ),
            organizationId: route.organizationId(c),
            documentType: parseStatutoryDocumentType(
              body.documentType,
            ),
            documentId: requiredValue(
              body.documentId,
              "documentId",
            ),
            reason: requiredValue(
              body.reason,
              "reason",
            ),
            changedBy: route.userId(c),
          }),
      });
    }),
);

transactionFoundationRoutes.post(
  "/statutory-snapshots/supersede",
  async (c) =>
    route.execute(async () => {
      const body = await route.json<{
        financeTenantId?: string;
        documentType?: string;
        documentId?: string;
        reason?: string;
        supersededByDocumentType?: string;
        supersededByDocumentId?: string;
      }>(c);

      return route.ok({
        snapshots:
          await new TransactionStatutorySnapshotService(
            c.env.DB,
          ).supersedeActiveSnapshots({
            tenantId: route.tenantCode(c),
            financeTenantId: requiredValue(
              body.financeTenantId,
              "financeTenantId",
            ),
            organizationId: route.organizationId(c),
            documentType: parseStatutoryDocumentType(
              body.documentType,
            ),
            documentId: requiredValue(
              body.documentId,
              "documentId",
            ),
            reason: requiredValue(
              body.reason,
              "reason",
            ),
            changedBy: route.userId(c),
            supersededByDocumentType:
              parseStatutoryDocumentType(
                body.supersededByDocumentType,
              ),
            supersededByDocumentId:
              requiredValue(
                body.supersededByDocumentId,
                "supersededByDocumentId",
              ),
          }),
      });
    }),
);
