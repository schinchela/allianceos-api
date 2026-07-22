import {
  Hono,
} from "hono";

import {
  financialAuditRoutes,
} from "../finance/financial-audit-engine";
import {
  FinancialAuditStatementSetService,
} from "../finance/financial-audit-engine/services";
import {
  BaseFinanceRoute,
} from "../finance/shared/base/BaseFinanceRoute";
import {
  requireFinanceAuditAccess,
} from "./auditAccess.middleware";
import {
  AuditFinanceService,
} from "./auditFinance.service";
import {
  AuditVoucherEvidenceService,
} from "./auditVoucherEvidence.service";

type Bindings = {
  DB: D1Database;
};

type Variables = {
  tenantId?: string;
  userId?: string;
};

class AuditRoute extends BaseFinanceRoute {}

const helper =
  new AuditRoute();

export const auditRoutes =
  new Hono<{
    Bindings: Bindings;
    Variables: Variables;
  }>();

auditRoutes.use(
  "*",
  requireFinanceAuditAccess,
);

auditRoutes.get(
  "/workspace",
  async (c) => {
    try {
      const organizationId =
        helper.organizationId(c);

      const data =
        await new AuditFinanceService(
          c.env.DB,
        ).getWorkspace({
          tenantId:
            helper.tenantCode(c),
          financeTenantId:
            await helper.financeTenantId(
              c,
            ),
          organizationId,
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
        });

      return c.json({
        success: true,
        data,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load Finance Audit workspace.",
        },
        400,
      );
    }
  },
);

auditRoutes.get(
  "/postings",
  async (c) => {
    try {
      const data =
        await new AuditFinanceService(
          c.env.DB,
        ).listPostings({
          tenantId:
            helper.tenantCode(c),
          financeTenantId:
            await helper.financeTenantId(
              c,
            ),
          organizationId:
            helper.organizationId(c),
          financialYearId:
            c.req.query(
              "financialYearId",
            ) || null,
          status:
            c.req.query("status") ||
            null,
          sourceEngine:
            c.req.query(
              "sourceEngine",
            ) || null,
          search:
            c.req.query("search") ||
            null,
          limit: Number(
            c.req.query("limit") ||
              50,
          ),
          offset: Number(
            c.req.query("offset") ||
              0,
          ),
        });

      return c.json({
        success: true,
        data,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load Finance postings.",
        },
        400,
      );
    }
  },
);

auditRoutes.get(
  "/postings/:postingRequestId/evidence",
  async (c) => {
    try {
      const data =
        await new AuditVoucherEvidenceService(
          c.env.DB,
        ).getEvidence({
          tenantId:
            helper.tenantCode(c),
          financeTenantId:
            await helper.financeTenantId(
              c,
            ),
          organizationId:
            helper.organizationId(c),
          postingRequestId:
            c.req.param(
              "postingRequestId",
            ),
        });

      return c.json({
        success: true,
        data,
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load sealed voucher evidence.",
        },
        400,
      );
    }
  },
);

auditRoutes.get(
  "/financial-statements",
  async (c) => {
    try {
      const service =
        new FinancialAuditStatementSetService(
          c.env.DB,
        );

      const sets = await service.listSets({
        context: {
          tenantId:
            helper.tenantCode(c),
          financeTenantId:
            await helper.financeTenantId(c),
          organizationId:
            helper.organizationId(c),
          userId:
            helper.userId(c),
        },
        financialYearId:
          c.req.query("financialYearId") ||
          null,
      });

      return c.json({
        success: true,
        data: { sets },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load audited financial statements.",
        },
        400,
      );
    }
  },
);

auditRoutes.post(
  "/financial-statements",
  async (c) => {
    try {
      const body = await c.req.json();
      const service =
        new FinancialAuditStatementSetService(
          c.env.DB,
        );

      const statementSet =
        await service.createSnapshot({
          context: {
            tenantId:
              helper.tenantCode(c),
            financeTenantId:
              await helper.financeTenantId(c),
            organizationId:
              helper.organizationId(c),
            userId:
              helper.userId(c),
          },
          financialYearId:
            body.financialYearId,
          engagementId:
            body.engagementId || null,
        });

      return c.json({
        success: true,
        data: { statementSet },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to create financial statement snapshot.",
        },
        400,
      );
    }
  },
);

auditRoutes.get(
  "/financial-statements/financial-years",
  async (c) => {
    try {
      const service =
        new FinancialAuditStatementSetService(
          c.env.DB,
        );

      const financialYears =
        await service.listFinancialYears({
          context: {
            tenantId:
              helper.tenantCode(c),
            financeTenantId:
              await helper.financeTenantId(c),
            organizationId:
              helper.organizationId(c),
            userId:
              helper.userId(c),
          },
        });

      return c.json({
        success: true,
        data: { financialYears },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load Finance financial years.",
        },
        400,
      );
    }
  },
);

auditRoutes.get(
  "/financial-statements/:id",
  async (c) => {
    try {
      const service =
        new FinancialAuditStatementSetService(
          c.env.DB,
        );

      const statementSet =
        await service.getSet({
          context: {
            tenantId:
              helper.tenantCode(c),
            financeTenantId:
              await helper.financeTenantId(c),
            organizationId:
              helper.organizationId(c),
            userId:
              helper.userId(c),
          },
          statementSetId:
            c.req.param("id"),
        });

      return c.json({
        success: true,
        data: { statementSet },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to load financial statement set.",
        },
        400,
      );
    }
  },
);

auditRoutes.post(
  "/financial-statements/:id/mark-audited",
  async (c) => {
    try {
      const body = await c.req.json();
      const service =
        new FinancialAuditStatementSetService(
          c.env.DB,
        );

      const statementSet =
        await service.markAudited({
          context: {
            tenantId:
              helper.tenantCode(c),
            financeTenantId:
              await helper.financeTenantId(c),
            organizationId:
              helper.organizationId(c),
            userId:
              helper.userId(c),
          },
          statementSetId:
            c.req.param("id"),
          conclusion:
            body.conclusion,
        });

      return c.json({
        success: true,
        data: { statementSet },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to mark statements audited.",
        },
        400,
      );
    }
  },
);

auditRoutes.post(
  "/financial-statements/:id/finalize",
  async (c) => {
    try {
      const service =
        new FinancialAuditStatementSetService(
          c.env.DB,
        );

      const statementSet =
        await service.finalize({
          context: {
            tenantId:
              helper.tenantCode(c),
            financeTenantId:
              await helper.financeTenantId(c),
            organizationId:
              helper.organizationId(c),
            userId:
              helper.userId(c),
          },
          statementSetId:
            c.req.param("id"),
        });

      return c.json({
        success: true,
        data: { statementSet },
      });
    } catch (error) {
      return c.json(
        {
          success: false,
          error:
            error instanceof Error
              ? error.message
              : "Unable to finalize audited statements.",
        },
        400,
      );
    }
  },
);

auditRoutes.route(
  "/financial-audit",
  financialAuditRoutes,
);
