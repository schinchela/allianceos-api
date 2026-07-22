import { Hono } from "hono";

import {
  BaseFinanceRoute,
} from "../../shared/base/BaseFinanceRoute";
import {
  SettlementPaymentBridgeService,
  StatutoryComplianceService,
  StatutoryLiabilityService,
  StatutoryReconciliationService,
  StatutoryReportService,
  StatutorySettlementInstructionService,
  StatutorySettlementService,
} from "../services";
import {
  StatutoryComplianceRepository,
  StatutoryLiabilityRepository,
  StatutoryReconciliationRepository,
  StatutoryReportRepository,
  StatutorySettlementInstructionRepository,
} from "../repositories";
import {
  StatutorySettlementPresentationService,
} from "../services/statutorySettlementPresentation.service";
import {
  listStatutorySettlementProviders,
} from "../providers/statutorySettlementProviderCatalog";


type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class StatutorySettlementRoute
  extends BaseFinanceRoute {}

const handler =
  new StatutorySettlementRoute();

export const statutorySettlementRoutes =
  new Hono<{
    Bindings: FinanceBindings;
    Variables: FinanceVariables;
  }>();

function settlementService():
  StatutorySettlementService {
  return new StatutorySettlementService();
}

function presentationService():
  StatutorySettlementPresentationService {
  return new StatutorySettlementPresentationService();
}

function paymentBridgeService(
  c: any,
): SettlementPaymentBridgeService {
  return new SettlementPaymentBridgeService(
    c.env.DB,
  );
}

function reportService(
  c: any,
): StatutoryReportService {
  return new StatutoryReportService(
    new StatutoryReportRepository(
      c.env.DB,
    ),
  );
}

function reconciliationService(
  c: any,
): StatutoryReconciliationService {
  return new StatutoryReconciliationService(
    new StatutoryReconciliationRepository(
      c.env.DB,
    ),
  );
}

function complianceService(
  c: any,
): StatutoryComplianceService {
  return new StatutoryComplianceService(
    new StatutoryComplianceRepository(
      c.env.DB,
    ),
  );
}

function instructionService(
  c: any,
): StatutorySettlementInstructionService {
  const liabilities =
    new StatutoryLiabilityRepository(
      c.env.DB,
    );

  return new StatutorySettlementInstructionService(
    liabilities,
    new StatutorySettlementInstructionRepository(
      c.env.DB,
    ),
    new StatutorySettlementService(),
  );
}

function liabilityService(
  c: any,
): StatutoryLiabilityService {
  return new StatutoryLiabilityService(
    new StatutoryLiabilityRepository(
      c.env.DB,
    ),
  );
}

statutorySettlementRoutes.get(
  "/reports/overview",
  async (c) =>
    handler.execute(async () => {
      const report =
        await reportService(c).overview({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return handler.ok({ report });
    }),
);

statutorySettlementRoutes.get(
  "/reports/liability-aging",
  async (c) =>
    handler.execute(async () => {
      const report =
        await reportService(
          c,
        ).liabilityAging({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return handler.ok({ report });
    }),
);

statutorySettlementRoutes.get(
  "/reports/settlement-register",
  async (c) =>
    handler.execute(async () => {
      const report =
        await reportService(
          c,
        ).settlementRegister({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return handler.ok({ report });
    }),
);

statutorySettlementRoutes.get(
  "/reports/audit-evidence",
  async (c) =>
    handler.execute(async () => {
      const report =
        await reportService(
          c,
        ).auditEvidence({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return handler.ok({ report });
    }),
);

statutorySettlementRoutes.get(
  "/providers",
  async () =>
    handler.execute(async () =>
      handler.ok({
        providers:
          listStatutorySettlementProviders(),
      }),
    ),
);

statutorySettlementRoutes.get(
  "/reconciliations",
  async (c) =>
    handler.execute(async () => {
      const reconciliations =
        await reconciliationService(
          c,
        ).list({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          status:
            c.req.query("status") ||
            null,
        });

      return handler.ok({
        reconciliations,
      });
    }),
);

statutorySettlementRoutes.get(
  "/reconciliations/summary",
  async (c) =>
    handler.execute(async () => {
      const summary =
        await reconciliationService(
          c,
        ).summary({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return handler.ok({
        summary,
      });
    }),
);

statutorySettlementRoutes.post(
  "/reconciliations/run",
  async (c) =>
    handler.execute(async () => {
      const result =
        await reconciliationService(
          c,
        ).run({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          userId:
            handler.userId(c),
        });

      return handler.ok({
        result,
      });
    }),
);

statutorySettlementRoutes.post(
  "/reconciliations/:id/review",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const reconciliation =
        await reconciliationService(
          c,
        ).review({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          id: c.req.param("id"),
          notes:
            String(body.notes || ""),
          userId:
            handler.userId(c),
        });

      return handler.ok({
        reconciliation,
      });
    }),
);

statutorySettlementRoutes.get(
  "/calendar",
  async (c) =>
    handler.execute(async () => {
      const calendar =
        await complianceService(c).calendar({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          fromDate:
            c.req.query("fromDate") ||
            null,
          toDate:
            c.req.query("toDate") ||
            null,
        });

      return handler.ok({
        calendar,
      });
    }),
);

statutorySettlementRoutes.post(
  "/exceptions/synchronize",
  async (c) =>
    handler.execute(async () => {
      const result =
        await complianceService(
          c,
        ).synchronizeOverdueExceptions({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          userId:
            handler.userId(c),
        });

      return handler.ok({ result });
    }),
);

statutorySettlementRoutes.get(
  "/exceptions",
  async (c) =>
    handler.execute(async () => {
      const exceptions =
        await complianceService(
          c,
        ).listExceptions({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          status:
            c.req.query("status") ||
            null,
          severity:
            c.req.query("severity") ||
            null,
        });

      return handler.ok({
        exceptions,
      });
    }),
);

statutorySettlementRoutes.post(
  "/exceptions",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const severity =
        String(
          body.severity || "MEDIUM",
        ).toUpperCase();

      if (
        ![
          "LOW",
          "MEDIUM",
          "HIGH",
          "CRITICAL",
        ].includes(severity)
      ) {
        throw new Error(
          "Unsupported exception severity.",
        );
      }

      const exception =
        await complianceService(
          c,
        ).createException({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            String(
              body.financialYearId,
            ),
          statutoryLiabilityId:
            typeof body.statutoryLiabilityId ===
            "string"
              ? body.statutoryLiabilityId
              : null,
          settlementInstructionId:
            typeof body.settlementInstructionId ===
            "string"
              ? body.settlementInstructionId
              : null,
          exceptionCode:
            String(
              body.exceptionCode,
            ),
          title:
            String(body.title),
          description:
            typeof body.description ===
            "string"
              ? body.description
              : null,
          exceptionType:
            String(
              body.exceptionType,
            ),
          severity:
            severity as
              | "LOW"
              | "MEDIUM"
              | "HIGH"
              | "CRITICAL",
          dueDate:
            typeof body.dueDate ===
            "string"
              ? body.dueDate
              : null,
          ownerUserId:
            typeof body.ownerUserId ===
            "string"
              ? body.ownerUserId
              : null,
          source: "MANUAL",
          metadata:
            body.metadata &&
            typeof body.metadata ===
              "object"
              ? body.metadata
              : undefined,
          userId:
            handler.userId(c),
        });

      return handler.created({
        exception,
      });
    }),
);

statutorySettlementRoutes.post(
  "/exceptions/:id/status",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const status =
        String(
          body.status || "",
        ).toUpperCase();

      if (
        ![
          "OPEN",
          "IN_REVIEW",
          "RESOLVED",
          "DISMISSED",
        ].includes(status)
      ) {
        throw new Error(
          "Unsupported exception status.",
        );
      }

      const exception =
        await complianceService(
          c,
        ).updateException({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          id: c.req.param("id"),
          status:
            status as
              | "OPEN"
              | "IN_REVIEW"
              | "RESOLVED"
              | "DISMISSED",
          ownerUserId:
            typeof body.ownerUserId ===
            "string"
              ? body.ownerUserId
              : null,
          resolutionNotes:
            typeof body.resolutionNotes ===
            "string"
              ? body.resolutionNotes
              : null,
          userId:
            handler.userId(c),
        });

      return handler.ok({
        exception,
      });
    }),
);

statutorySettlementRoutes.post(
  "/liabilities/publish",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const result =
        await liabilityService(c).publish({
          input: {
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(c),
            organizationId:
              handler.organizationId(c),
            financialYearId:
              String(
                body.financialYearId,
              ),
            countryCode:
              String(
                body.countryCode,
              ),
            regime:
              String(body.regime),
            adapterCode:
              String(
                body.adapterCode,
              ),
            jurisdictionCode:
              typeof body.jurisdictionCode ===
              "string"
                ? body.jurisdictionCode
                : null,
            liabilityCode:
              String(
                body.liabilityCode,
              ),
            liabilityName:
              String(
                body.liabilityName,
              ),
            periodFrom:
              String(
                body.periodFrom,
              ),
            periodTo:
              String(body.periodTo),
            dueDate:
              String(body.dueDate),
            totalTaxableAmount:
              Number(
                body.totalTaxableAmount ||
                  0,
              ),
            totalTaxAmount:
              Number(
                body.totalTaxAmount ||
                  0,
              ),
            totalInterestAmount:
              Number(
                body.totalInterestAmount ||
                  0,
              ),
            totalPenaltyAmount:
              Number(
                body.totalPenaltyAmount ||
                  0,
              ),
            totalFeeAmount:
              Number(
                body.totalFeeAmount ||
                  0,
              ),
            currencyCode:
              String(
                body.currencyCode ||
                  "INR",
              ),
            metadata:
              body.metadata &&
              typeof body.metadata ===
                "object"
                ? body.metadata
                : undefined,
            sourceEngine:
              String(
                body.sourceEngine,
              ),
            sourceType:
              String(
                body.sourceType,
              ),
            sourceId:
              String(
                body.sourceId,
              ),
            sourceVersion:
              typeof body.sourceVersion ===
              "string"
                ? body.sourceVersion
                : null,
          },
          userId:
            handler.userId(c),
        });

      return result.created
        ? handler.created(result)
        : handler.ok(result);
    }),
);

statutorySettlementRoutes.post(
  "/liabilities/publish-batch",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      if (
        !Array.isArray(
          body.liabilities,
        )
      ) {
        throw new Error(
          "liabilities must be an array.",
        );
      }

      const financeTenantId =
        await handler.financeTenantId(c);

      const result =
        await liabilityService(
          c,
        ).publishBatch({
          inputs:
            body.liabilities.map(
              (
                liability:
                  Record<string, any>,
              ) => ({
                tenantId:
                  handler.tenantCode(c),
                financeTenantId,
                organizationId:
                  handler.organizationId(c),
                financialYearId:
                  String(
                    liability.financialYearId,
                  ),
                countryCode:
                  String(
                    liability.countryCode,
                  ),
                regime:
                  String(
                    liability.regime,
                  ),
                adapterCode:
                  String(
                    liability.adapterCode,
                  ),
                jurisdictionCode:
                  typeof liability.jurisdictionCode ===
                  "string"
                    ? liability.jurisdictionCode
                    : null,
                liabilityCode:
                  String(
                    liability.liabilityCode,
                  ),
                liabilityName:
                  String(
                    liability.liabilityName,
                  ),
                periodFrom:
                  String(
                    liability.periodFrom,
                  ),
                periodTo:
                  String(
                    liability.periodTo,
                  ),
                dueDate:
                  String(
                    liability.dueDate,
                  ),
                totalTaxableAmount:
                  Number(
                    liability.totalTaxableAmount ||
                      0,
                  ),
                totalTaxAmount:
                  Number(
                    liability.totalTaxAmount ||
                      0,
                  ),
                totalInterestAmount:
                  Number(
                    liability.totalInterestAmount ||
                      0,
                  ),
                totalPenaltyAmount:
                  Number(
                    liability.totalPenaltyAmount ||
                      0,
                  ),
                totalFeeAmount:
                  Number(
                    liability.totalFeeAmount ||
                      0,
                  ),
                currencyCode:
                  String(
                    liability.currencyCode ||
                      "INR",
                  ),
                metadata:
                  liability.metadata &&
                  typeof liability.metadata ===
                    "object"
                    ? liability.metadata
                    : undefined,
                sourceEngine:
                  String(
                    liability.sourceEngine,
                  ),
                sourceType:
                  String(
                    liability.sourceType,
                  ),
                sourceId:
                  String(
                    liability.sourceId,
                  ),
                sourceVersion:
                  typeof liability.sourceVersion ===
                  "string"
                    ? liability.sourceVersion
                    : null,
              }),
            ),
          userId:
            handler.userId(c),
        });

      return handler.ok({
        result,
      });
    }),
);

statutorySettlementRoutes.get(
  "/liabilities/:id/events",
  async (c) =>
    handler.execute(async () => {
      const events =
        await liabilityService(
          c,
        ).publicationEvents({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          liabilityId:
            c.req.param("id"),
        });

      return handler.ok({
        events,
      });
    }),
);

statutorySettlementRoutes.get(
  "/liabilities",
  async (c) =>
    handler.execute(async () => {
      const liabilities =
        await liabilityService(c).list({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          status:
            c.req.query("status") ||
            null,
          regime:
            c.req.query("regime") ||
            null,
        });

      return handler.ok({
        liabilities,
      });
    }),
);

statutorySettlementRoutes.get(
  "/summary",
  async (c) =>
    handler.execute(async () => {
      const summary =
        await liabilityService(c).summary({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return handler.ok({
        summary,
      });
    }),
);

statutorySettlementRoutes.post(
  "/liabilities",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const liability =
        await liabilityService(c).create({
          input: {
            tenantId:
              handler.tenantCode(c),
            financeTenantId:
              await handler.financeTenantId(c),
            organizationId:
              String(
                body.organizationId,
              ),
            financialYearId:
              String(
                body.financialYearId,
              ),
            countryCode:
              String(
                body.countryCode,
              ),
            regime:
              String(body.regime),
            adapterCode:
              String(
                body.adapterCode,
              ),
            jurisdictionCode:
              typeof body.jurisdictionCode ===
              "string"
                ? body.jurisdictionCode
                : null,
            liabilityCode:
              String(
                body.liabilityCode,
              ),
            liabilityName:
              String(
                body.liabilityName,
              ),
            periodFrom:
              String(
                body.periodFrom,
              ),
            periodTo:
              String(body.periodTo),
            dueDate:
              String(body.dueDate),
            totalTaxableAmount:
              Number(
                body.totalTaxableAmount ||
                  0,
              ),
            totalTaxAmount:
              Number(
                body.totalTaxAmount ||
                  0,
              ),
            totalInterestAmount:
              Number(
                body.totalInterestAmount ||
                  0,
              ),
            totalPenaltyAmount:
              Number(
                body.totalPenaltyAmount ||
                  0,
              ),
            totalFeeAmount:
              Number(
                body.totalFeeAmount ||
                  0,
              ),
            currencyCode:
              String(
                body.currencyCode ||
                  "INR",
              ),
            metadata:
              body.metadata &&
              typeof body.metadata ===
                "object"
                ? body.metadata
                : undefined,
          },
          userId:
            handler.userId(c),
          sourceEngine:
            typeof body.sourceEngine ===
            "string"
              ? body.sourceEngine
              : null,
          sourceType:
            typeof body.sourceType ===
            "string"
              ? body.sourceType
              : null,
          sourceId:
            typeof body.sourceId ===
            "string"
              ? body.sourceId
              : null,
        });

      return handler.created({
        liability,
      });
    }),
);

statutorySettlementRoutes.get(
  "/instructions",
  async (c) =>
    handler.execute(async () => {
      const instructions =
        await instructionService(c).list({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          status:
            c.req.query("status") ||
            null,
        });

      return handler.ok({
        instructions,
      });
    }),
);

statutorySettlementRoutes.get(
  "/instructions/:id",
  async (c) =>
    handler.execute(async () => {
      const instruction =
        await instructionService(c).getById({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          id: c.req.param("id"),
        });

      if (!instruction) {
        throw new Error(
          "Statutory settlement instruction was not found.",
        );
      }

      return handler.ok({
        instruction,
      });
    }),
);

statutorySettlementRoutes.post(
  "/instructions",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const instruction =
        await instructionService(
          c,
        ).generateAndPersist({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            String(
              body.financialYearId,
            ),
          liabilityIds:
            Array.isArray(
              body.liabilityIds,
            )
              ? body.liabilityIds.map(
                  String,
                )
              : [],
          metadata:
            body.metadata &&
            typeof body.metadata ===
              "object"
              ? body.metadata
              : undefined,
          userId:
            handler.userId(c),
        });

      return handler.created({
        instruction,
      });
    }),
);

statutorySettlementRoutes.post(
  "/generate",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      if (
        !Array.isArray(
          body.liabilities,
        )
      ) {
        throw new Error(
          "liabilities must be an array.",
        );
      }

      const instruction =
        await settlementService().generate({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            String(
              body.organizationId,
            ),
          financialYearId:
            String(
              body.financialYearId,
            ),
          liabilities:
            body.liabilities,
          metadata:
            body.metadata &&
            typeof body.metadata ===
              "object"
              ? body.metadata
              : undefined,
        });

      const settlement =
        presentationService().present(
          body.liabilities,
          instruction,
        );

      return handler.ok({
        settlement,
      });
    }),
);

statutorySettlementRoutes.get(
  "/instructions/:id/events",
  async (c) =>
    handler.execute(async () => {
      const events =
        await instructionService(
          c,
        ).listEvents({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          instructionId:
            c.req.param("id"),
        });

      return handler.ok({ events });
    }),
);

statutorySettlementRoutes.post(
  "/instructions/:id/payment-voucher",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const instruction =
        await instructionService(
          c,
        ).getById({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          id: c.req.param("id"),
        });

      if (!instruction) {
        throw new Error(
          "Statutory settlement instruction was not found.",
        );
      }

      const settlementInstruction = {
        generated: true,
        adapterCode:
          instruction.adapterCode,
        countryCode:
          instruction.countryCode,
        paymentReference:
          instruction.paymentReference,
        reason:
          instruction.providerReason,
        payload:
          instruction.providerPayload,
        metadata:
          instruction.metadata ||
          undefined,
      };

      const paymentVoucher =
        await paymentBridgeService(
          c,
        ).createPaymentVoucher({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          financialYearId:
            instruction.financialYearId,
          settlementInstruction:
            settlementInstruction as any,
          voucherDate:
            String(body.voucherDate),
          paymentMode:
            body.paymentMode ||
            "BANK",
          paymentAccountId:
            String(
              body.paymentAccountId,
            ),
          expenseAccountId:
            String(
              body.expenseAccountId,
            ),
          payeePartyId:
            typeof body.payeePartyId ===
            "string"
              ? body.payeePartyId
              : null,
          referenceNumber:
            typeof body.referenceNumber ===
            "string"
              ? body.referenceNumber
              : null,
          narration:
            typeof body.narration ===
            "string"
              ? body.narration
              : null,
          instrumentNumber:
            typeof body.instrumentNumber ===
            "string"
              ? body.instrumentNumber
              : null,
          instrumentDate:
            typeof body.instrumentDate ===
            "string"
              ? body.instrumentDate
              : null,
          bankReferenceNumber:
            typeof body.bankReferenceNumber ===
            "string"
              ? body.bankReferenceNumber
              : null,
          userId:
            handler.userId(c),
        });

      const updated =
        await instructionService(
          c,
        ).linkPaymentVoucher({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          instructionId:
            c.req.param("id"),
          paymentVoucherId:
            paymentVoucher.id,
          referenceNumber:
            typeof body.referenceNumber ===
            "string"
              ? body.referenceNumber
              : null,
          userId:
            handler.userId(c),
        });

      return handler.created({
        paymentVoucher,
        instruction: updated,
      });
    }),
);

statutorySettlementRoutes.post(
  "/instructions/:id/status",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const status =
        String(
          body.status || "",
        ).toUpperCase();

      if (
        ![
          "PAID",
          "FAILED",
          "CANCELLED",
        ].includes(status)
      ) {
        throw new Error(
          "Unsupported statutory settlement status.",
        );
      }

      const instruction =
        await instructionService(
          c,
        ).updateLifecycle({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          instructionId:
            c.req.param("id"),
          status:
            status as
              | "PAID"
              | "FAILED"
              | "CANCELLED",
          referenceNumber:
            typeof body.referenceNumber ===
            "string"
              ? body.referenceNumber
              : null,
          remarks:
            typeof body.remarks ===
            "string"
              ? body.remarks
              : null,
          payload:
            body.payload,
          userId:
            handler.userId(c),
        });

      return handler.ok({
        instruction,
      });
    }),
);

statutorySettlementRoutes.post(
  "/payments",
  async (c) =>
    handler.execute(async () => {
      const body =
        await handler.json<
          Record<string, any>
        >(c);

      const paymentVoucher =
        await paymentBridgeService(
          c,
        ).createPaymentVoucher({
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            String(
              body.organizationId,
            ),
          financialYearId:
            String(
              body.financialYearId,
            ),
          settlementInstruction:
            body.settlementInstruction,
          voucherDate:
            String(
              body.voucherDate,
            ),
          paymentMode:
            body.paymentMode ??
            "BANK",
          paymentAccountId:
            String(
              body.paymentAccountId,
            ),
          expenseAccountId:
            String(
              body.expenseAccountId,
            ),
          payeePartyId:
            typeof body.payeePartyId ===
            "string"
              ? body.payeePartyId
              : null,
          referenceNumber:
            typeof body.referenceNumber ===
            "string"
              ? body.referenceNumber
              : null,
          narration:
            typeof body.narration ===
            "string"
              ? body.narration
              : null,
          instrumentNumber:
            typeof body.instrumentNumber ===
            "string"
              ? body.instrumentNumber
              : null,
          instrumentDate:
            typeof body.instrumentDate ===
            "string"
              ? body.instrumentDate
              : null,
          bankReferenceNumber:
            typeof body.bankReferenceNumber ===
            "string"
              ? body.bankReferenceNumber
              : null,
          userId:
            handler.userId(c),
        });

      return handler.created({
        paymentVoucher,
      });
    }),
);
