import type { FinanceReportFilter } from "../../reporting-engine/entities/reporting.types";
import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type {
  FinanceCommandCenterAlert,
  FinanceCommandCenterBuildParams,
  FinanceCommandCenterCard,
  FinanceCommandCenterDataset,
  FinanceCommandCenterFilters,
  FinanceCommandCenterLink,
  FinanceCommandCenterSummary,
} from "../entities";
import {
  FinanceCommandCenterRepository,
  type FinanceCommandCenterReportBundle,
} from "../repository";

export class FinanceCommandCenterService {
  private readonly repository: FinanceCommandCenterRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new FinanceCommandCenterRepository(db);
  }

  async getCommandCenter(
    params: Omit<FinanceCommandCenterBuildParams, "generatedAt">,
  ): Promise<FinanceCommandCenterDataset> {
    const generatedAt = new Date().toISOString();

    const filters = this.normalizeFilters(params.filters);

        const workspace = await this.repository.getWorkspaceContext({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      userId: params.userId ?? null,
      accountingPeriodId: params.filters.accountingPeriodId ?? null,
    });

    const reports = await this.repository.getCommandCenterReports({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      filters,
      generatedAt,
    });

    const summary = this.buildSummary(reports);
    const cards = this.buildCards(summary);
    const alerts = this.buildAlerts(summary);
    const links = this.buildLinks();

    return {
      workspace,
      reportInfo: {
        reportCode: "FINANCE_COMMAND_CENTER",
        title: "Finance Command Center",
        generatedAt,
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        financialYearId: filters.financialYearId,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
      },
      summary,
      cards,
      alerts,
      links,
    };
  }

  private normalizeFilters(
    filters: FinanceCommandCenterFilters,
  ): FinanceReportFilter {
    return {
      organizationId: filters.organizationId,
      financialYearId: filters.financialYearId ?? null,
      fromDate: filters.fromDate ?? null,
      toDate: filters.toDate ?? null,
      accountId: null,
      partyId: null,
    };
  }

  private buildSummary(
    reports: FinanceCommandCenterReportBundle,
  ): FinanceCommandCenterSummary {
    const cashBalance = this.roundAmount(reports.cashBook.summary.closingCash);
    const bankBalance = this.roundAmount(reports.bankBook.summary.closingBank);

    const cashAndBankBalance = this.roundAmount(
      cashBalance + bankBalance,
    );

    const totalIncome = this.roundAmount(
      reports.profitAndLoss.summary.totalIncome,
    );

    const totalExpenses = this.roundAmount(
      reports.profitAndLoss.summary.totalExpense,
    );

    const netProfit = this.roundAmount(reports.profitAndLoss.summary.netProfit);

    const totalAssets = this.roundAmount(
      reports.balanceSheet.summary.totalAssets,
    );

    const totalLiabilities = this.roundAmount(
      reports.balanceSheet.summary.totalLiabilities,
    );

    const totalEquity = this.roundAmount(
      reports.balanceSheet.summary.totalEquity,
    );

    return {
      cashBalance,
      bankBalance,
      cashAndBankBalance,
      totalReceivables: null,
      totalPayables: null,
      totalIncome,
      totalExpenses,
      netProfit,
      totalAssets,
      totalLiabilities,
      totalEquity,
      gstPayable: null,
      tdsPayable: null,
      draftVouchers: null,
      pendingPostings: null,
      postedToday: null,
    };
  }

  private buildCards(
    summary: FinanceCommandCenterSummary,
  ): FinanceCommandCenterCard[] {
    const cards: FinanceCommandCenterCard[] = [
      {
        code: "CASH_BANK_BALANCE",
        label: "Cash & Bank",
        helper: "Available across cash and bank accounts",
        group: "PRIMARY_POSITION",
        displayOrder: 10,
        value: summary.cashAndBankBalance,
        valueType: "AMOUNT",
        available: true,
        status:
          summary.cashAndBankBalance < 0
            ? "CRITICAL"
            : "HEALTHY",
      },
      {
        code: "RECEIVABLES_OUTSTANDING",
        label: "Receivables",
        helper: "Customer balances awaiting collection",
        group: "PRIMARY_POSITION",
        displayOrder: 20,
        value: summary.totalReceivables,
        valueType: "AMOUNT",
        available:
          summary.totalReceivables !== null,
        status: "INFO",
      },
      {
        code: "PAYABLES_OUTSTANDING",
        label: "Payables",
        helper: "Vendor balances awaiting payment",
        group: "PRIMARY_POSITION",
        displayOrder: 30,
        value: summary.totalPayables,
        valueType: "AMOUNT",
        available:
          summary.totalPayables !== null,
        status: "INFO",
      },
      {
        code: "CURRENT_PERIOD_INCOME",
        label: "Period Income",
        helper: "Income posted in the selected period",
        group: "PRIMARY_POSITION",
        displayOrder: 40,
        value: summary.totalIncome,
        valueType: "AMOUNT",
        available: true,
        status: "INFO",
      },
      {
        code: "OPERATING_RESULT",
        label: "Operating Result",
        helper: "Current-period surplus or profit",
        group: "PRIMARY_POSITION",
        displayOrder: 50,
        value: summary.netProfit,
        valueType: "AMOUNT",
        available: true,
        status:
          summary.netProfit < 0
            ? "WARNING"
            : "HEALTHY",
      },
      {
        code: "CURRENT_PERIOD_EXPENSES",
        label: "Period Expenses",
        helper: "Expenses posted in the selected period",
        group: "OPERATIONS_CONTROL",
        displayOrder: 110,
        value: summary.totalExpenses,
        valueType: "AMOUNT",
        available: true,
        status: "INFO",
      },
      {
        code: "UNPOSTED_VOUCHERS",
        label: "Unposted Vouchers",
        helper: "Transactions still awaiting posting",
        group: "OPERATIONS_CONTROL",
        displayOrder: 120,
        value:
          summary.pendingPostings ??
          summary.draftVouchers,
        valueType: "COUNT",
        available:
          summary.pendingPostings !== null ||
          summary.draftVouchers !== null,
        status:
          Number(
            summary.pendingPostings ??
              summary.draftVouchers ??
              0,
          ) > 0
            ? "WARNING"
            : "HEALTHY",
      },
      {
        code: "POSTED_TODAY",
        label: "Posted Today",
        helper: "Vouchers posted today",
        group: "OPERATIONS_CONTROL",
        displayOrder: 130,
        value: summary.postedToday,
        valueType: "COUNT",
        available:
          summary.postedToday !== null,
        status: "INFO",
      },
      {
        code: "STATUTORY_LIABILITIES_DUE",
        label: "Statutory Due",
        helper: "Outstanding GST and withholding liabilities",
        group: "OPERATIONS_CONTROL",
        displayOrder: 140,
        value:
          summary.gstPayable !== null ||
          summary.tdsPayable !== null
            ? this.roundAmount(
                (summary.gstPayable ?? 0) +
                  (summary.tdsPayable ?? 0),
              )
            : null,
        valueType: "AMOUNT",
        available:
          summary.gstPayable !== null ||
          summary.tdsPayable !== null,
        status:
          (summary.gstPayable ?? 0) +
            (summary.tdsPayable ?? 0) >
          0
            ? "WARNING"
            : "HEALTHY",
      },
      {
        code: "TOTAL_ASSETS",
        label: "Total Assets",
        helper: "Assets reported by the Balance Sheet",
        group: "BALANCE_SHEET",
        displayOrder: 210,
        value: summary.totalAssets,
        valueType: "AMOUNT",
        available: true,
        status: "INFO",
      },
      {
        code: "TOTAL_LIABILITIES",
        label: "Total Liabilities",
        helper: "Liabilities reported by the Balance Sheet",
        group: "BALANCE_SHEET",
        displayOrder: 220,
        value: summary.totalLiabilities,
        valueType: "AMOUNT",
        available: true,
        status: "INFO",
      },
      {
        code: "TOTAL_EQUITY",
        label: "Total Equity",
        helper: "Equity reported by the Balance Sheet",
        group: "BALANCE_SHEET",
        displayOrder: 230,
        value: summary.totalEquity,
        valueType: "AMOUNT",
        available: true,
        status: "INFO",
      },
    ];

    return cards.sort(
      (left, right) =>
        left.displayOrder -
        right.displayOrder,
    );
  }

  private buildAlerts(
    summary: FinanceCommandCenterSummary,
  ): FinanceCommandCenterAlert[] {
    const alerts: FinanceCommandCenterAlert[] = [];

    if (summary.cashBalance < 0) {
      alerts.push({
        code: "NEGATIVE_CASH_BALANCE",
        severity: "CRITICAL",
        title: "Negative cash balance",
        message:
          "Cash balance is negative. Review cash postings and cash ledger classification.",
        metadata: {
          cashBalance: summary.cashBalance,
        },
      });
    }

    if (summary.bankBalance < 0) {
      alerts.push({
        code: "NEGATIVE_BANK_BALANCE",
        severity: "CRITICAL",
        title: "Negative bank balance",
        message:
          "Bank balance is negative. Review bank postings, overdraft accounts, or bank ledger classification.",
        metadata: {
          bankBalance: summary.bankBalance,
        },
      });
    }

    if (summary.netProfit < 0) {
      alerts.push({
        code: "NET_LOSS",
        severity: "WARNING",
        title: "Net loss",
        message:
          "Profit & Loss currently shows a net loss for the selected period.",
        metadata: {
          netProfit: summary.netProfit,
        },
      });
    }

    const balanceSheetDifference = this.roundAmount(
      summary.totalAssets - summary.totalLiabilities - summary.totalEquity,
    );

    if (Math.abs(balanceSheetDifference) > 0.01) {
      alerts.push({
        code: "BALANCE_SHEET_IMBALANCE",
        severity: "CRITICAL",
        title: "Balance Sheet imbalance",
        message:
          "Balance Sheet totals are not balanced. Review classifications and ledger postings.",
        metadata: {
          totalAssets: summary.totalAssets,
          totalLiabilities: summary.totalLiabilities,
          totalEquity: summary.totalEquity,
          difference: balanceSheetDifference,
        },
      });
    }

    if (alerts.length === 0) {
      alerts.push({
        code: "FINANCE_HEALTHY",
        severity: "INFO",
        title: "Finance checks look healthy",
        message:
          "No critical Command Center alerts were detected for the selected period.",
      });
    }

    return alerts;
  }

  private buildLinks(): FinanceCommandCenterLink[] {
    return [
      {
        code: "TRIAL_BALANCE",
        label: "Trial Balance",
        route: "/finance/reports/trial-balance",
      },
      {
        code: "BALANCE_SHEET",
        label: "Balance Sheet",
        route: "/finance/reports/balance-sheet",
      },
      {
        code: "PROFIT_AND_LOSS",
        label: "Profit & Loss",
        route: "/finance/reports/profit-and-loss",
      },
      {
        code: "CASH_BOOK",
        label: "Cash Book",
        route: "/finance/reports/cash-book",
      },
      {
        code: "BANK_BOOK",
        label: "Bank Book",
        route: "/finance/reports/bank-book",
      },
      {
        code: "GENERAL_LEDGER",
        label: "General Ledger",
        route: "/finance/reports/general-ledger",
      },
    ];
  }

  private roundAmount(value: number): number {
    if (!Number.isFinite(value)) {
      return 0;
    }

    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}