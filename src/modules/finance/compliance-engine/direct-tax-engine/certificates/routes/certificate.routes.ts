import { Hono } from "hono";

import { BaseFinanceRoute } from "../../../../shared/base/BaseFinanceRoute";

import {
  CertificateConsumptionService,
  CertificateService,
} from "../services";

import {
  D1CertificateConsumptionRepository,
  D1CertificateRepository,
} from "../repositories";

import {
  buildCertificateFilters,
  validateCreateDirectTaxCertificate,
  validateUpdateDirectTaxCertificate,
} from "../validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class DirectTaxCertificateRoute extends BaseFinanceRoute {}

const handler = new DirectTaxCertificateRoute();

export const directTaxCertificateRoutes =
  new Hono<{
    Bindings: FinanceBindings;
    Variables: FinanceVariables;
  }>();

function certificateService(
  c: any,
): CertificateService {
  return new CertificateService(
    new D1CertificateRepository(c.env.DB),
  );
}

function consumptionService(
  c: any,
): CertificateConsumptionService {
  return new CertificateConsumptionService(
    new D1CertificateConsumptionRepository(c.env.DB),
  );
}

directTaxCertificateRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const certificates =
      await certificateService(c).search(
        buildCertificateFilters({
          tenantId: handler.tenantCode(c),
          financeTenantId: await handler.financeTenantId(c),
          organizationId:
            c.req.query("organizationId") ?? null,
          financialYearId:
            c.req.query("financialYearId") ?? null,
          partyId: c.req.query("partyId") ?? null,
          pan: c.req.query("pan") ?? null,
          withholdingCode:
            c.req.query("withholdingCode") ?? null,
          paymentNatureCode:
            c.req.query("paymentNatureCode") ?? null,
          certificateNumber:
            c.req.query("certificateNumber") ?? null,
          status: c.req.query("status") ?? null,
        }),
      );

    return handler.ok({ certificates });
  }),
);

directTaxCertificateRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const body =
      await handler.json<Record<string, unknown>>(c);

    const input =
      validateCreateDirectTaxCertificate({
        ...body,
        tenantId:
          body.tenantId ?? handler.tenantCode(c),
        financeTenantId:
          body.financeTenantId ??
          await handler.financeTenantId(c),
        createdBy:
          body.createdBy ??
          handler.userId(c) ??
          undefined,
        updatedBy:
          body.updatedBy ??
          handler.userId(c) ??
          undefined,
      });

    const certificate =
      await certificateService(c).create(input);

    return handler.created({ certificate });
  }),
);

directTaxCertificateRoutes.get("/:id", async (c) =>
  handler.execute(async () => {
    const certificate =
      await certificateService(c).findById(
        handler.tenantCode(c),
        handler.pathId(c, "id"),
      );

    if (!certificate) {
      return handler.fail(
        "NOT_FOUND",
        "Direct tax certificate not found.",
        404,
      );
    }

    return handler.ok({ certificate });
  }),
);

directTaxCertificateRoutes.put("/:id", async (c) =>
  handler.execute(async () => {
    const service = certificateService(c);

    const current =
      await service.findById(
        handler.tenantCode(c),
        handler.pathId(c, "id"),
      );

    if (!current) {
      return handler.fail(
        "NOT_FOUND",
        "Direct tax certificate not found.",
        404,
      );
    }

    const input =
      validateUpdateDirectTaxCertificate(
        current,
        await handler.json(c),
      );

    const certificate =
      await service.update({
        ...input,
        updatedBy: handler.userId(c) ?? undefined,
      });

    return handler.ok({ certificate });
  }),
);

directTaxCertificateRoutes.get("/:id/remaining", async (c) =>
  handler.execute(async () => {
    const certificate =
      await certificateService(c).findById(
        handler.tenantCode(c),
        handler.pathId(c, "id"),
      );

    if (!certificate) {
      return handler.fail(
        "NOT_FOUND",
        "Direct tax certificate not found.",
        404,
      );
    }

    const remainingAmount =
      await consumptionService(c).getRemainingAmount(
        certificate,
      );

    return handler.ok({
      certificateId: certificate.id,
      approvedAmountLimit:
        certificate.approvedAmountLimit ?? null,
      remainingAmount,
    });
  }),
);