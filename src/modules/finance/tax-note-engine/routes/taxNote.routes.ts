import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import type {
  CreateTaxNoteInput,
  TaxNote,
  TaxNoteListFilter,
  TaxNoteType,
  UpdateTaxNoteInput,
} from "../entities";
import { TaxNoteRepository } from "../repositories";
import {
  TaxNotePostingService,
  TaxNoteService,
} from "../services";

import {
  TransactionStatutoryPreviewService,
} from "../../transaction-foundation";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

type TaxNoteRouteApp = Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>;

class TaxNoteRoute extends BaseFinanceRoute {}

const handler = new TaxNoteRoute();

function taxNoteService(c: any): TaxNoteService {
  return new TaxNoteService(
    new TaxNoteRepository(c.env.DB),
  );
}

function taxNotePostingService(
  c: any,
): TaxNotePostingService {
  return new TaxNotePostingService(
    c.env.DB,
  );
}

function statutoryPreviewService(
  c: any,
): TransactionStatutoryPreviewService {
  return new TransactionStatutoryPreviewService(
    c.env.DB,
  );
}

function optionalText(
  value: unknown,
): string | null {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    return null;
  }

  return value.trim();
}

function resolveOrganizationId(
  c: any,
  body?: Record<string, unknown>,
): string {
  const value =
    optionalText(body?.organizationId) ??
    optionalText(
      c.req.query("organizationId"),
    ) ??
    optionalText(
      c.req.header("x-organization-id"),
    );

  if (!value) {
    handler.validation({
      organizationId:
        "organizationId is required in the request body, query string, or x-organization-id header.",
    });
  }

  return value as string;
}

function listFilters(
  c: any,
  taxNoteType: TaxNoteType,
  organizationId: string,
): TaxNoteListFilter {
  return {
    organizationId,
    financialYearId:
      optionalText(
        c.req.query("financialYearId"),
      ),
    taxNoteType,
    status:
      optionalText(
        c.req.query("status"),
      ) as TaxNoteListFilter["status"],
    reportingStatus:
      optionalText(
        c.req.query("reportingStatus"),
      ) as TaxNoteListFilter["reportingStatus"],
    partyId:
      optionalText(
        c.req.query("partyId"),
      ),
    originalDocumentType:
      optionalText(
        c.req.query(
          "originalDocumentType",
        ),
      ) as TaxNoteListFilter["originalDocumentType"],
    originalDocumentId:
      optionalText(
        c.req.query(
          "originalDocumentId",
        ),
      ),
    returnPeriodId:
      optionalText(
        c.req.query("returnPeriodId"),
      ),
    fromDate:
      optionalText(
        c.req.query("fromDate"),
      ),
    toDate:
      optionalText(
        c.req.query("toDate"),
      ),
  };
}

async function ensureRouteType(
  c: any,
  taxNoteType: TaxNoteType,
  organizationId: string,
  id: string,
): Promise<TaxNote> {
  const note =
    await taxNoteService(c).getById({
      tenantId:
        handler.tenantCode(c),
      financeTenantId:
        await handler.financeTenantId(c),
      organizationId,
      id,
    });

  handler.ensure(
    note.taxNoteType ===
      taxNoteType,
    taxNoteType ===
      "TAX_DEBIT_NOTE"
      ? "The requested document is not a Tax Debit Note."
      : "The requested document is not a Tax Credit Note.",
  );

  return note;
}

function registerCollectionRoutes(
  routes: TaxNoteRouteApp,
  taxNoteType: TaxNoteType,
): void {
  const listHandler = async (c: any) =>
    handler.execute(async () => {
      const organizationId =
        resolveOrganizationId(c);

      const notes =
        await taxNoteService(c).list({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId,
          filters: listFilters(
            c,
            taxNoteType,
            organizationId,
          ),
        });

      return handler.ok({ notes });
    });

  routes.get("", listHandler);
  routes.get("/", listHandler);

  routes.post("", async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          CreateTaxNoteInput
        >(c);

      const organizationId =
        resolveOrganizationId(
          c,
          body as unknown as
            Record<string, unknown>,
        );

      const note =
        await taxNoteService(c).create({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          userId:
            handler.userId(c),
          input: {
            ...body,
            organizationId,
            taxNoteType,
          },
        });

      return handler.created({
        note,
      });
    }),
  );

  routes.post("/", async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          CreateTaxNoteInput
        >(c);

      const organizationId =
        resolveOrganizationId(
          c,
          body as unknown as
            Record<string, unknown>,
        );

      const note =
        await taxNoteService(c).create({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          userId:
            handler.userId(c),
          input: {
            ...body,
            organizationId,
            taxNoteType,
          },
        });

      return handler.created({
        note,
      });
    }),
  );
}

function registerDocumentRoutes(
  routes: TaxNoteRouteApp,
  taxNoteType: TaxNoteType,
): void {
  routes.get("/:id", async (c) =>
    handler.execute(async () => {
      const organizationId =
        resolveOrganizationId(c);

      const note =
        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          handler.pathId(c, "id"),
        );

      return handler.ok({ note });
    }),
  );

  routes.put("/:id", async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          UpdateTaxNoteInput
        >(c);

      const organizationId =
        resolveOrganizationId(
          c,
          body as unknown as
            Record<string, unknown>,
        );

      const id =
        handler.pathId(c, "id");

      await ensureRouteType(
        c,
        taxNoteType,
        organizationId,
        id,
      );

      const note =
        await taxNoteService(c).update({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId,
          id,
          userId:
            handler.userId(c),
          input: body,
        });

      return handler.ok({ note });
    }),
  );

  routes.get(
    "/:id/events",
    async (c) =>
      handler.execute(async () => {
        const organizationId =
          resolveOrganizationId(c);

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const events =
          await taxNoteService(
            c,
          ).listEvents({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            taxNoteId: id,
          });

        return handler.ok({
          events,
        });
      }),
  );

  routes.get(
    "/:id/validation",
    async (c) =>
      handler.execute(async () => {
        const organizationId =
          resolveOrganizationId(c);

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const validation =
          await taxNoteService(
            c,
          ).calculateValidation({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
          });

        return handler.ok({
          validation,
        });
      }),
  );

  routes.post(
    "/:id/validate",
    async (c) =>
      handler.execute(async () => {
        const body =
          await c.req
            .json()
            .catch(() => ({}));

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNoteService(
            c,
          ).validate({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
          });

        return handler.ok({ note });
      }),
  );

  routes.post(
    "/:id/return-to-draft",
    async (c) =>
      handler.execute(async () => {
        const body =
          await c.req
            .json()
            .catch(() => ({}));

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNoteService(
            c,
          ).returnToDraft({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
            reason:
              optionalText(
                body.reason,
              ) ?? undefined,
          });

        return handler.ok({ note });
      }),
  );

  routes.post(
    "/:id/approve",
    async (c) =>
      handler.execute(async () => {
        const body =
          await c.req
            .json()
            .catch(() => ({}));

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNoteService(
            c,
          ).approve({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
          });

        return handler.ok({ note });
      }),
  );

  routes.post(
    "/:id/return-to-validated",
    async (c) =>
      handler.execute(async () => {
        const body =
          await c.req
            .json()
            .catch(() => ({}));

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNoteService(
            c,
          ).returnToValidated({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
            reason:
              optionalText(
                body.reason,
              ) ?? undefined,
          });

        return handler.ok({ note });
      }),
  );

  routes.get(
    "/:id/posting-preview",
    async (c) =>
      handler.execute(async () => {
        const organizationId =
          resolveOrganizationId(c);

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await ensureRouteType(
            c,
            taxNoteType,
            organizationId,
            id,
          );

        const plan =
          await taxNotePostingService(
            c,
          ).buildPlan({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
          });

        const statutoryPreview =
          await statutoryPreviewService(
            c,
          ).preview({
            documentType:
              taxNoteType,
            documentId: note.id,
            transactionDate:
              note.taxNoteDate,
            supplyType:
              note.supplyType,
            lawVersion: "2017",
            lines: note.lines.map(
              (line) => ({
                lineId: line.id,
                lineNumber:
                  line.lineNumber,
                itemType:
                  line.itemType,
                description:
                  line.description,
                classificationCode:
                  line.classificationCode,
                reverseChargeApplicable:
                  line
                    .reverseChargeApplicable,
                conditionContext: {
                  statutoryReasonCode:
                    note
                      .statutoryReasonCode,
                  originalDocumentType:
                    note
                      .originalDocumentType,
                  originalDocumentId:
                    note
                      .originalDocumentId,
                  partyId:
                    note.partyId,
                  taxTreatmentCode:
                    line
                      .taxTreatmentCode,
                },
              }),
            ),
          });

        return handler.ok({
          postingPreview: plan,
          statutoryPreview,
        });
      }),
  );

  routes.post(
    "/:id/post",
    async (c) =>
      handler.execute(async () => {
        const body =
          await c.req
            .json()
            .catch(() => ({}));

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNotePostingService(
            c,
          ).post({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
          });

        return handler.ok({ note });
      }),
  );

  routes.get(
    "/:id/reporting-readiness",
    async (c) =>
      handler.execute(async () => {
        const organizationId =
          resolveOrganizationId(c);

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const readiness =
          await taxNoteService(
            c,
          ).evaluateReportingReadiness({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
          });

        return handler.ok({
          readiness,
        });
      }),
  );

  routes.post(
    "/:id/mark-reporting-ready",
    async (c) =>
      handler.execute(async () => {
        const body =
          await c.req
            .json()
            .catch(() => ({}));

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNoteService(
            c,
          ).markReportingReady({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
          });

        return handler.ok({ note });
      }),
  );

  routes.post(
    "/:id/cancel",
    async (c) =>
      handler.execute(async () => {
        const body =
          await handler.json<{
            organizationId?: string;
            reason: string;
          }>(c);

        const organizationId =
          resolveOrganizationId(
            c,
            body,
          );

        const id =
          handler.pathId(c, "id");

        await ensureRouteType(
          c,
          taxNoteType,
          organizationId,
          id,
        );

        const note =
          await taxNoteService(
            c,
          ).cancel({
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(
                c,
              ),
            organizationId,
            id,
            userId:
              handler.userId(c),
            reason:
              body.reason,
          });

        return handler.ok({ note });
      }),
  );
}

function createTaxNoteRoutes(
  taxNoteType: TaxNoteType,
): TaxNoteRouteApp {
  const routes =
    new Hono<{
      Bindings: FinanceBindings;
      Variables: FinanceVariables;
    }>();

  registerCollectionRoutes(
    routes,
    taxNoteType,
  );

  registerDocumentRoutes(
    routes,
    taxNoteType,
  );

  return routes;
}

export const taxDebitNoteRoutes =
  createTaxNoteRoutes(
    "TAX_DEBIT_NOTE",
  );

export const taxCreditNoteRoutes =
  createTaxNoteRoutes(
    "TAX_CREDIT_NOTE",
  );
