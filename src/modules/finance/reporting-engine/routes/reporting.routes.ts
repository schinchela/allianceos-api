import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import type { FinanceReportCode } from "../entities/reporting.types";
import { ReportingRepository } from "../repositories/reporting.repository";
import { ReportingService } from "../services/reporting.service";
import {
  FinancialAuditStatementSetService,
} from "../../financial-audit-engine/services";
import { validateReportFilters } from "../validators/reporting.validators";

type FinanceBindings = {
  DB: D1Database;
};

type FinanceVariables = {
  tenantId?: string;
  userId?: string;
};

class ReportingRoute extends BaseFinanceRoute {}

const handler = new ReportingRoute();

export const reportingRoutes = new Hono<{
  Bindings: FinanceBindings;
  Variables: FinanceVariables;
}>();

function service(c: any): ReportingService {
  return new ReportingService(new ReportingRepository(c.env.DB));
}

async function generateReport(c: any, code: FinanceReportCode) {
  const filters = validateReportFilters({
    organizationId: c.req.query("organizationId"),
    financialYearId: c.req.query("financialYearId"),
    fromDate: c.req.query("fromDate"),
    toDate: c.req.query("toDate"),
    accountId: c.req.query("accountId"),
    partyId: c.req.query("partyId"),
  });

  const report = await service(c).generate({
    code,
    tenantId: handler.tenantCode(c),
    financeTenantId: await handler.financeTenantId(c),
    organizationId: filters.organizationId,
    filters,
  });

  return handler.ok({ report });
}
reportingRoutes.get("/", async (c) =>
  handler.execute(async () => {
    return handler.ok({
      reports: service(c).listReports(),
    });
  }),
);
reportingRoutes.get("/trial-balance", async (c) =>
  handler.execute(async () => generateReport(c, "TRIAL_BALANCE")),
);

reportingRoutes.get("/day-book", async (c) =>
  handler.execute(async () => generateReport(c, "DAY_BOOK")),
);

reportingRoutes.get("/general-ledger", async (c) =>
  handler.execute(async () => generateReport(c, "GENERAL_LEDGER")),
);

reportingRoutes.get("/account-ledger", async (c) =>
  handler.execute(async () => generateReport(c, "ACCOUNT_LEDGER")),
);

reportingRoutes.get("/cash-book", async (c) =>
  handler.execute(async () => generateReport(c, "CASH_BOOK")),
);

reportingRoutes.get("/bank-book", async (c) =>
  handler.execute(async () => generateReport(c, "BANK_BOOK")),
);

reportingRoutes.get("/balance-sheet", async (c) =>
  handler.execute(async () => generateReport(c, "BALANCE_SHEET")),
);

reportingRoutes.get("/profit-and-loss", async (c) =>
  handler.execute(async () => generateReport(c, "PROFIT_AND_LOSS")),
);

reportingRoutes.get("/income-and-expenditure", async (c) =>
  handler.execute(async () => generateReport(c, "INCOME_AND_EXPENDITURE")),
);

reportingRoutes.get("/receipts-and-payments", async (c) =>
  handler.execute(async () => generateReport(c, "RECEIPTS_AND_PAYMENTS")),
);

reportingRoutes.get("/cash-flow", async (c) =>
  handler.execute(async () => generateReport(c, "CASH_FLOW")),
);

reportingRoutes.get("/funds-flow", async (c) =>
  handler.execute(async () => generateReport(c, "FUNDS_FLOW")),
);

reportingRoutes.get("/schedules", async (c) =>
  handler.execute(async () => generateReport(c, "SCHEDULES")),
);

reportingRoutes.get("/gstr3b", async (c) =>
  handler.execute(async () => generateReport(c, "GSTR3B")),
);

reportingRoutes.get("/gstr1", async (c) =>
  handler.execute(async () => generateReport(c, "GSTR1")),
);

reportingRoutes.get("/purchase-register", async (c) =>
  handler.execute(async () => generateReport(c, "PURCHASE_REGISTER")),
);

reportingRoutes.get("/itc-register", async (c) =>
  handler.execute(async () => generateReport(c, "ITC_REGISTER")),
);

reportingRoutes.get("/sales-register", async (c) =>
  handler.execute(async () => generateReport(c, "SALES_REGISTER")),
);
reportingRoutes.get("/vendor-gst-summary", async (c) =>
    handler.execute(async () => generateReport(c, "VENDOR_GST_SUMMARY"),
    ),
);
reportingRoutes.get("/customer-gst-summary",  async (c) =>
    handler.execute(async () => generateReport(c, "CUSTOMER_GST_SUMMARY"),
    ),
);

reportingRoutes.get("/comparative-trial-balance", async (c) =>
  handler.execute(async () =>
    generateReport(c, "COMPARATIVE_TRIAL_BALANCE"),
  ),
);

reportingRoutes.get("/comparative-balance-sheet", async (c) =>
  handler.execute(async () =>
    generateReport(c, "COMPARATIVE_BALANCE_SHEET"),
  ),
);
reportingRoutes.get("/comparative-profit-and-loss", async (c) =>
  handler.execute(async () =>
    generateReport(c, "COMPARATIVE_PROFIT_AND_LOSS"),
  ),
);

reportingRoutes.get("/common-size-balance-sheet", async (c) =>
  handler.execute(async () =>
    generateReport(c, "COMMON_SIZE_BALANCE_SHEET"),
  ),
);
reportingRoutes.get("/common-size-profit-and-loss", async (c) =>
  handler.execute(async () =>
    generateReport(c, "COMMON_SIZE_PROFIT_AND_LOSS"),
  ),
);

reportingRoutes.get("/ratio-analysis", async (c) =>
  handler.execute(async () => generateReport(c, "RATIO_ANALYSIS")),
);
reportingRoutes.get("/trend-analysis", async (c) =>
  handler.execute(async () => generateReport(c, "TREND_ANALYSIS")),
);

reportingRoutes.get("/monthly-trial-balance", async (c) =>
  handler.execute(async () => generateReport(c, "MONTHLY_TRIAL_BALANCE")),
);

reportingRoutes.get("/monthly-balance-sheet", async (c) =>
    handler.execute(async () =>
        generateReport(c, "MONTHLY_BALANCE_SHEET"),
    ),
);

reportingRoutes.get("/monthly-profit-and-loss", async (c) =>
  handler.execute(async () =>
    generateReport(c, "MONTHLY_PROFIT_AND_LOSS"),
  ),
);

reportingRoutes.get("/quarterly-trial-balance", async (c) =>
  handler.execute(async () =>
    generateReport(c, "QUARTERLY_TRIAL_BALANCE"),
  ),
);

reportingRoutes.get("/quarterly-balance-sheet", async (c) =>
  handler.execute(async () =>
    generateReport(c, "QUARTERLY_BALANCE_SHEET"),
  ),
);

reportingRoutes.get("/quarterly-profit-and-loss", async (c) =>
  handler.execute(async () =>
    generateReport(c, "QUARTERLY_PROFIT_AND_LOSS"),
  ),
);

reportingRoutes.get("/multi-year-balance-sheet", async (c) =>
  handler.execute(async () =>
    generateReport(c, "MULTI_YEAR_BALANCE_SHEET"),
  ),
);

reportingRoutes.get("/multi-year-profit-and-loss", async (c) =>
  handler.execute(async () =>
    generateReport(c, "MULTI_YEAR_PROFIT_AND_LOSS"),
  ),
);

reportingRoutes.get("/audit-status", async (c) =>
  handler.execute(async () => {
    const financialYearId =
      c.req.query("financialYearId");

    if (!financialYearId) {
      throw new Error("Financial year is required.");
    }

    const status =
      await new FinancialAuditStatementSetService(
        c.env.DB,
      ).getErpStatus({
        context: {
          tenantId:
            handler.tenantCode(c),
          financeTenantId:
            await handler.financeTenantId(c),
          organizationId:
            handler.organizationId(c),
          userId:
            handler.userId(c),
        },
        financialYearId,
      });

    return handler.ok({ status });
  }),
);
