import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

import type {
  AccountLedgerReport,
  BalanceSheetReport,
  BalanceSheetSectionRow,
  BankBookReport,
  CashBookReport,
  DayBookReport,
  DayBookRow,
  FinanceReportCapabilities,
  FinanceReportCode,
  FinanceReportFilter,
  FinanceReportInfo,
  GeneralLedgerReport,
  LedgerReportRow,
  LedgerReportSummary,
  ProfitAndLossReport,
  ProfitAndLossSectionRow,
  TrialBalanceReport,
  TrialBalanceRow,
  IncomeAndExpenditureReport,
  IncomeAndExpenditureSectionRow,
  ReceiptsAndPaymentsReport,
  ReceiptsAndPaymentsSectionRow,
  CashFlowReport,
  CashFlowSectionRow,
  FundsFlowReport,
  FundsFlowSectionRow,
  SchedulesReport,
  ScheduleRow,
  ScheduleSection,
} from "../entities/reporting.types";
import { LedgerReportQueryBuilder } from "../query-builders/ledger.query";

type TrialBalanceRowDb = {
  account_id: string;
  account_code: string | null;
  account_name: string | null;
  account_type: string | null;
  total_debit: number;
  total_credit: number;
  closing_balance: number;
};
type StatutoryReportRowDb = {
  report_code: string;
  schedule_code: string;
  bucket_code: string;
  line_code: string;

  taxable_value: number;
  igst_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  utgst_amount: number;
  cess_amount: number;
  total_tax_amount: number;
  gross_amount: number;
};

type LedgerReportRowDb = {
  ledger_entry_id: string;
  posting_request_id: string;
  transaction_date: string;
  reference_number: string | null;
  narration: string | null;
  account_id: string;
  account_code: string | null;
  account_name: string | null;
  account_type: string | null;
  party_id: string | null;
  debit: number;
  credit: number;
  running_balance: number;
};

type LedgerStyleReportCode =
  | "GENERAL_LEDGER"
  | "ACCOUNT_LEDGER"
  | "CASH_BOOK"
  | "BANK_BOOK";

export type LedgerStyleReport =
  | GeneralLedgerReport
  | AccountLedgerReport
  | CashBookReport
  | BankBookReport;

type PartyGstSummaryRowDb = {
  party_id: string | null;
  party_type: string | null;
  party_role: string | null;
  invoice_count: number;
  taxable_value: number;
  igst_amount: number;
  cgst_amount: number;
  sgst_amount: number;
  utgst_amount: number;
  cess_amount: number;
  total_tax_amount: number;
};
const DEFAULT_CURRENCY = "INR";

function capabilities(): FinanceReportCapabilities {
  return {
    pdf: true,
    excel: true,
    csv: true,
    print: true,
    drillDown: true,
  };
}

function periodLabel(filters: FinanceReportFilter): string | null {
  if (filters.fromDate && filters.toDate) {
    return `${filters.fromDate} to ${filters.toDate}`;
  }

  if (filters.fromDate) {
    return `From ${filters.fromDate}`;
  }

  if (filters.toDate) {
    return `Up to ${filters.toDate}`;
  }

  return null;
}

function reportInfo(params: {
  code: FinanceReportCode;
  title: string;
  organizationId: string;
  financialYearId?: string | null;
  generatedAt: string;
  isBalanced: boolean | null;
}): FinanceReportInfo {
  return {
    code: params.code,
    title: params.title,
    organizationId: params.organizationId,
    financialYearId: params.financialYearId ?? null,
    period: null,
    generatedAt: params.generatedAt,
    generatedBy: null,
    currency: DEFAULT_CURRENCY,
    isBalanced: params.isBalanced,
  };
}


type CanonicalStatementAccountType =
  | "ASSET"
  | "LIABILITY"
  | "EQUITY"
  | "INCOME"
  | "EXPENSE"
  | "UNCLASSIFIED";

function normaliseStatementAccountType(
  value: string | null,
): CanonicalStatementAccountType {
  const normalised = String(value || "")
    .trim()
    .toUpperCase()
    .replace(/[\s-]+/g, "_");

  if (
    normalised === "ASSET" ||
    normalised === "ASSETS"
  ) {
    return "ASSET";
  }

  if (
    normalised === "LIABILITY" ||
    normalised === "LIABILITIES"
  ) {
    return "LIABILITY";
  }

  if (
    normalised === "EQUITY" ||
    normalised === "CAPITAL"
  ) {
    return "EQUITY";
  }

  if (
    normalised === "INCOME" ||
    normalised === "REVENUE"
  ) {
    return "INCOME";
  }

  if (
    normalised === "EXPENSE" ||
    normalised === "EXPENSES"
  ) {
    return "EXPENSE";
  }

  return "UNCLASSIFIED";
}

function inferStatementAccountType(
  row: TrialBalanceRowDb,
): CanonicalStatementAccountType {
  const canonicalType =
    normaliseStatementAccountType(
      row.account_type,
    );

  if (canonicalType !== "UNCLASSIFIED") {
    return canonicalType;
  }

  const accountId = String(
    row.account_id || "",
  ).toUpperCase();
  const accountCode = String(
    row.account_code || "",
  ).toUpperCase();
  const accountName = String(
    row.account_name || "",
  ).toUpperCase();
  const value =
    `${accountId} ${accountCode} ${accountName}`;

  if (
    value.includes("INPUT_TAX") ||
    value.includes("INPUT TAX") ||
    value.includes("RECEIVABLE") ||
    value.includes("DEBTOR") ||
    value.includes("CASH") ||
    value.includes("BANK ACCOUNT")
  ) {
    return "ASSET";
  }

  if (
    value.includes("OUTPUT_TAX") ||
    value.includes("OUTPUT TAX") ||
    value.includes("PAYABLE") ||
    value.includes("CREDITOR") ||
    value.includes("TDS")
  ) {
    return "LIABILITY";
  }

  if (
    value.includes("CAPITAL") ||
    value.includes("RESERVE") ||
    value.includes("SURPLUS")
  ) {
    return "EQUITY";
  }

  if (
    value.includes("INCOME") ||
    value.includes("REVENUE") ||
    value.includes("SALES")
  ) {
    return "INCOME";
  }

  if (
    value.includes("EXPENSE") ||
    value.includes("PURCHASE") ||
    value.includes("COST") ||
    value.includes("CHARGES")
  ) {
    return "EXPENSE";
  }

  return "UNCLASSIFIED";
}

function statementAmount(
  row: TrialBalanceRowDb,
  accountType: CanonicalStatementAccountType,
): number {
  const closingBalance =
    Number(row.closing_balance || 0);

  if (
    accountType === "ASSET" ||
    accountType === "EXPENSE"
  ) {
    return closingBalance;
  }

  if (
    accountType === "LIABILITY" ||
    accountType === "EQUITY" ||
    accountType === "INCOME"
  ) {
    return -closingBalance;
  }

  return 0;
}

export class ReportingRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async getTrialBalance(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<TrialBalanceReport> {
    const query = LedgerReportQueryBuilder.buildTrialBalanceQuery(params);
    const rows = await this.all<TrialBalanceRowDb>(query.sql, query.bindings);

    const mappedRows: TrialBalanceRow[] = rows.map((row) => {
      const closingBalance = Number(row.closing_balance || 0);

      return {
        accountId: row.account_id,
        accountCode: row.account_code,
        accountName: row.account_name,
        accountType: row.account_type,
        totalDebit: Number(row.total_debit || 0),
        totalCredit: Number(row.total_credit || 0),
        closingBalance,
        debitBalance: closingBalance > 0 ? closingBalance : 0,
        creditBalance: closingBalance < 0 ? Math.abs(closingBalance) : 0,
      };
    });

    const totalDebit = mappedRows.reduce((sum, row) => sum + row.debitBalance, 0);
    const totalCredit = mappedRows.reduce(
      (sum, row) => sum + row.creditBalance,
      0,
    );
    const difference = totalDebit - totalCredit;

    return {
      reportInfo: {
        ...reportInfo({
          code: "TRIAL_BALANCE",
          title: "Trial Balance",
          organizationId: params.organizationId,
          financialYearId: params.filters.financialYearId,
          generatedAt: params.generatedAt,
          isBalanced: difference === 0,
        }),
        period: periodLabel(params.filters),
      },
      filters: params.filters,
      summary: {
        totalDebit,
        totalCredit,
        difference,
        isBalanced: difference === 0,
      },
      data: {
        rows: mappedRows,
      },
      capabilities: capabilities(),
    };
  }

  async getDayBook(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<DayBookReport> {
    const rows = await this.getLedgerRows({
      ...params,
      reportCode: "GENERAL_LEDGER",
    });

    const transactions: DayBookRow[] = rows.map((row) => ({
      postingRequestId: row.postingRequestId,
      transactionDate: row.transactionDate,
      referenceNumber: row.referenceNumber,
      narration: row.narration,
      accountId: row.accountId,
      accountCode: row.accountCode,
      accountName: row.accountName,
      debit: row.debit,
      credit: row.credit,
    }));

    const totalDebit = transactions.reduce((sum, row) => sum + row.debit, 0);
    const totalCredit = transactions.reduce((sum, row) => sum + row.credit, 0);
    const difference = totalDebit - totalCredit;

    return {
      reportInfo: {
        ...reportInfo({
          code: "DAY_BOOK",
          title: "Day Book",
          organizationId: params.organizationId,
          financialYearId: params.filters.financialYearId,
          generatedAt: params.generatedAt,
          isBalanced: difference === 0,
        }),
        period: periodLabel(params.filters),
      },
      filters: params.filters,
      summary: {
        totalDebit,
        totalCredit,
        difference,
        isBalanced: difference === 0,
      },
      data: {
        transactions,
      },
      capabilities: capabilities(),
    };
  }

  async getGeneralLedger(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<GeneralLedgerReport> {
    const rows = await this.getLedgerRows({
      ...params,
      reportCode: "GENERAL_LEDGER",
    });

    return {
      reportInfo: {
        ...reportInfo({
          code: "GENERAL_LEDGER",
          title: "General Ledger",
          organizationId: params.organizationId,
          financialYearId: params.filters.financialYearId,
          generatedAt: params.generatedAt,
          isBalanced: true,
        }),
        period: periodLabel(params.filters),
      },
      filters: params.filters,
      summary: this.ledgerSummary(rows),
      data: {
        entries: rows,
      },
      capabilities: capabilities(),
    };
  }

  async getAccountLedger(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<GeneralLedgerReport> {
    const rows = await this.getLedgerRows({
      ...params,
      reportCode: "ACCOUNT_LEDGER",
      accountId: params.filters.accountId,
    });

    return {
      reportInfo: {
        ...reportInfo({
          code: "ACCOUNT_LEDGER",
          title: "Account Ledger",
          organizationId: params.organizationId,
          financialYearId: params.filters.financialYearId,
          generatedAt: params.generatedAt,
          isBalanced: null,
        }),
        period: periodLabel(params.filters),
      },
      filters: params.filters,
      summary: this.ledgerSummary(rows),
      data: {
        entries: rows,
      },
      capabilities: capabilities(),
    };
  }

  async getCashBook(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<CashBookReport> {
    const rows = await this.getLedgerRows({
      ...params,
      reportCode: "CASH_BOOK",
      cashOnly: true,
    });

    const receipts = rows.reduce((sum, row) => sum + row.debit, 0);
    const payments = rows.reduce((sum, row) => sum + row.credit, 0);

    return {
      reportInfo: {
        ...reportInfo({
          code: "CASH_BOOK",
          title: "Cash Book",
          organizationId: params.organizationId,
          financialYearId: params.filters.financialYearId,
          generatedAt: params.generatedAt,
          isBalanced: null,
        }),
        period: periodLabel(params.filters),
      },
      filters: params.filters,
      summary: {
        openingCash: 0,
        receipts,
        payments,
        closingCash: receipts - payments,
      },
      data: {
        entries: rows,
      },
      capabilities: capabilities(),
    };
  }

  async getBankBook(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<BankBookReport> {
    const rows = await this.getLedgerRows({
      ...params,
      reportCode: "BANK_BOOK",
      bankOnly: true,
    });

    const receipts = rows.reduce((sum, row) => sum + row.debit, 0);
    const payments = rows.reduce((sum, row) => sum + row.credit, 0);

    return {
      reportInfo: {
        ...reportInfo({
          code: "BANK_BOOK",
          title: "Bank Book",
          organizationId: params.organizationId,
          financialYearId: params.filters.financialYearId,
          generatedAt: params.generatedAt,
          isBalanced: null,
        }),
        period: periodLabel(params.filters),
      },
      filters: params.filters,
      summary: {
        openingBank: 0,
        receipts,
        payments,
        closingBank: receipts - payments,
      },
      data: {
        entries: rows,
      },
      capabilities: capabilities(),
    };
  }

  async getBalanceSheet(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<BalanceSheetReport> {
    const query =
      LedgerReportQueryBuilder.buildTrialBalanceQuery({
        ...params,
        filters: {
          ...params.filters,
          fromDate: null,
        },
      });

    const rows =
      await this.all<TrialBalanceRowDb>(
        query.sql,
        query.bindings,
      );

    const assetRows: BalanceSheetSectionRow[] = [];
    const liabilityRows: BalanceSheetSectionRow[] = [];
    const equityRows: BalanceSheetSectionRow[] = [];
    const incomeRows: TrialBalanceRowDb[] = [];
    const expenseRows: TrialBalanceRowDb[] = [];
    const unclassifiedRows: TrialBalanceRowDb[] = [];

    for (const row of rows) {
      const closingBalance =
        Number(row.closing_balance || 0);

      if (Math.abs(closingBalance) <= 0.005) {
        continue;
      }

      const accountType =
        inferStatementAccountType(row);

      if (accountType === "UNCLASSIFIED") {
        unclassifiedRows.push(row);
        continue;
      }

      if (accountType === "INCOME") {
        incomeRows.push(row);
        continue;
      }

      if (accountType === "EXPENSE") {
        expenseRows.push(row);
        continue;
      }

      const amount =
        statementAmount(
          row,
          accountType,
        );

      const mappedRow: BalanceSheetSectionRow = {
        accountId: row.account_id,
        accountCode: row.account_code,
        accountName: row.account_name,
        accountType,
        amount,
      };

      if (accountType === "ASSET") {
        assetRows.push(mappedRow);
      } else if (
        accountType === "LIABILITY"
      ) {
        liabilityRows.push(mappedRow);
      } else if (
        accountType === "EQUITY"
      ) {
        equityRows.push(mappedRow);
      }
    }

    if (unclassifiedRows.length > 0) {
      throw new Error(
        `Balance Sheet has unclassified accounts: ${unclassifiedRows
          .map(
            (row) =>
              row.account_code ||
              row.account_id,
          )
          .join(", ")}`,
      );
    }

    const totalAssets =
      assetRows.reduce(
        (sum, row) =>
          sum + row.amount,
        0,
      );

    const totalLiabilities =
      liabilityRows.reduce(
        (sum, row) =>
          sum + row.amount,
        0,
      );

    const baseEquity =
      equityRows.reduce(
        (sum, row) =>
          sum + row.amount,
        0,
      );

    const totalIncome =
      incomeRows.reduce(
        (sum, row) =>
          sum +
          statementAmount(
            row,
            "INCOME",
          ),
        0,
      );

    const totalExpense =
      expenseRows.reduce(
        (sum, row) =>
          sum +
          statementAmount(
            row,
            "EXPENSE",
          ),
        0,
      );

    const currentProfit =
      totalIncome - totalExpense;

    const totalEquity =
      baseEquity + currentProfit;

    if (
      Math.abs(currentProfit) > 0.005
    ) {
      equityRows.push({
        accountId:
          "CURRENT_PERIOD_PROFIT_LOSS",
        accountCode: null,
        accountName:
          currentProfit >= 0
            ? "Current Period Profit"
            : "Current Period Loss",
        accountType: "EQUITY",
        amount: currentProfit,
      });
    }

    const difference =
      totalAssets -
      (
        totalLiabilities +
        totalEquity
      );

    const isBalanced =
      Math.abs(difference) <= 0.005;

    return {
      reportInfo: {
        ...reportInfo({
          code: "BALANCE_SHEET",
          title: "Balance Sheet",
          organizationId:
            params.organizationId,
          financialYearId:
            params.filters.financialYearId,
          generatedAt:
            params.generatedAt,
          isBalanced,
        }),
        period:
          params.filters.toDate
            ? `As at ${params.filters.toDate}`
            : periodLabel(
                params.filters,
              ),
      },
      filters: params.filters,
      summary: {
        totalAssets,
        totalLiabilities,
        totalEquity,
        difference,
        isBalanced,
      },
      data: {
        assets: {
          title: "Assets",
          total: totalAssets,
          rows: assetRows,
        },
        liabilities: {
          title: "Liabilities",
          total:
            totalLiabilities,
          rows: liabilityRows,
        },
        equity: {
          title: "Equity",
          total: totalEquity,
          rows: equityRows,
        },
      },
      capabilities: capabilities(),
    };
  }

  async getProfitAndLoss(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
  }): Promise<ProfitAndLossReport> {
    const query =
      LedgerReportQueryBuilder.buildTrialBalanceQuery(
        params,
      );

    const rows =
      await this.all<TrialBalanceRowDb>(
        query.sql,
        query.bindings,
      );

    const incomeRows: ProfitAndLossSectionRow[] = [];
    const expenseRows: ProfitAndLossSectionRow[] = [];
    const unclassifiedProfitAndLossRows:
      TrialBalanceRowDb[] = [];

    for (const row of rows) {
      const closingBalance =
        Number(row.closing_balance || 0);

      if (Math.abs(closingBalance) <= 0.005) {
        continue;
      }

      const accountType =
        inferStatementAccountType(row);

      if (
        accountType !== "INCOME" &&
        accountType !== "EXPENSE"
      ) {
        continue;
      }

      const amount =
        statementAmount(
          row,
          accountType,
        );

      const mappedRow: ProfitAndLossSectionRow = {
        accountId: row.account_id,
        accountCode: row.account_code,
        accountName: row.account_name,
        accountType,
        amount,
      };

      if (accountType === "INCOME") {
        incomeRows.push(mappedRow);
      } else if (
        accountType === "EXPENSE"
      ) {
        expenseRows.push(mappedRow);
      } else {
        unclassifiedProfitAndLossRows.push(
          row,
        );
      }
    }

    if (
      unclassifiedProfitAndLossRows.length >
      0
    ) {
      throw new Error(
        `Profit & Loss has unclassified accounts: ${unclassifiedProfitAndLossRows
          .map(
            (row) =>
              row.account_code ||
              row.account_id,
          )
          .join(", ")}`,
      );
    }

    const totalIncome =
      incomeRows.reduce(
        (sum, row) =>
          sum + row.amount,
        0,
      );

    const totalExpense =
      expenseRows.reduce(
        (sum, row) =>
          sum + row.amount,
        0,
      );

    const netProfit =
      totalIncome - totalExpense;

    return {
      reportInfo: {
        ...reportInfo({
          code: "PROFIT_AND_LOSS",
          title: "Profit & Loss",
          organizationId:
            params.organizationId,
          financialYearId:
            params.filters.financialYearId,
          generatedAt:
            params.generatedAt,
          isBalanced: null,
        }),
        period:
          periodLabel(
            params.filters,
          ),
      },
      filters: params.filters,
      summary: {
        totalIncome,
        totalExpense,
        netProfit,
      },
      data: {
        income: {
          title: "Income",
          total: totalIncome,
          rows: incomeRows,
        },
        expenses: {
          title: "Expenses",
          total: totalExpense,
          rows: expenseRows,
        },
      },
      capabilities: capabilities(),
    };
  }

  private async getLedgerRows(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
    generatedAt: string;
    reportCode: LedgerStyleReportCode;
    accountId?: string | null;
    cashOnly?: boolean;
    bankOnly?: boolean;
  }): Promise<LedgerReportRow[]> {
    const query = LedgerReportQueryBuilder.buildLedgerEntriesQuery(params);
    const rows = await this.all<LedgerReportRowDb>(query.sql, query.bindings);

    return rows.map((row) => ({
      ledgerEntryId: row.ledger_entry_id,
      postingRequestId: row.posting_request_id,
      transactionDate: row.transaction_date,
      referenceNumber: row.reference_number,
      narration: row.narration,
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: row.account_type,
      partyId: row.party_id,
      debit: Number(row.debit || 0),
      credit: Number(row.credit || 0),
      runningBalance: Number(row.running_balance || 0),
    }));
  }

  private ledgerSummary(rows: LedgerReportRow[]): LedgerReportSummary {
    const totalDebit = rows.reduce((sum, row) => sum + row.debit, 0);
    const totalCredit = rows.reduce((sum, row) => sum + row.credit, 0);
    const closingBalance =
      rows.length > 0 ? rows[rows.length - 1].runningBalance : 0;

    return {
      openingBalance: 0,
      closingBalance,
      totalDebit,
      totalCredit,
    };
  }


  async getIncomeAndExpenditure(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}): Promise<IncomeAndExpenditureReport> {
  const query = LedgerReportQueryBuilder.buildTrialBalanceQuery(params);
  const rows = await this.all<TrialBalanceRowDb>(query.sql, query.bindings);

  const incomeRows: IncomeAndExpenditureSectionRow[] = [];
  const expenditureRows: IncomeAndExpenditureSectionRow[] = [];

  const classifyAccount = (row: TrialBalanceRowDb): string => {
    const accountType = String(row.account_type || "").toUpperCase();
    const accountId = String(row.account_id || "").toUpperCase();
    const accountName = String(row.account_name || "").toUpperCase();
    const value = `${accountType} ${accountId} ${accountName}`;

    if (
      value.includes("INCOME") ||
      value.includes("REVENUE") ||
      value.includes("SALES")
    ) {
      return "INCOME";
    }

    if (
      value.includes("EXPENSE") ||
      value.includes("EXPENDITURE") ||
      value.includes("PURCHASE") ||
      value.includes("COST")
    ) {
      return "EXPENDITURE";
    }

    return "IGNORE";
  };

  for (const row of rows) {
    const amount = Number(row.closing_balance || 0);

    if (amount === 0) {
      continue;
    }

    const accountType = classifyAccount(row);

    if (accountType === "IGNORE") {
      continue;
    }

    const mapped: IncomeAndExpenditureSectionRow = {
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType,
      amount: Math.abs(amount),
    };

    if (accountType === "INCOME") {
      incomeRows.push(mapped);
    } else if (accountType === "EXPENDITURE") {
      expenditureRows.push(mapped);
    }
  }

  const totalIncome = incomeRows.reduce((sum, row) => sum + row.amount, 0);

  const totalExpenditure = expenditureRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const surplus = totalIncome - totalExpenditure;

  return {
    reportInfo: {
      ...reportInfo({
        code: "INCOME_AND_EXPENDITURE",
        title: "Income & Expenditure",
        organizationId: params.organizationId,
        financialYearId: params.filters.financialYearId,
        generatedAt: params.generatedAt,
        isBalanced: null,
      }),
      period: periodLabel(params.filters),
    },
    filters: params.filters,
    summary: {
      totalIncome,
      totalExpenditure,
      surplus,
    },
    data: {
      income: {
        title: "Income",
        total: totalIncome,
        rows: incomeRows,
      },
      expenditure: {
        title: "Expenditure",
        total: totalExpenditure,
        rows: expenditureRows,
      },
    },
    capabilities: capabilities(),
  };
}


async getReceiptsAndPayments(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}): Promise<ReceiptsAndPaymentsReport> {
  const query = LedgerReportQueryBuilder.buildLedgerEntriesQuery({
    ...params,
    cashOnly: false,
    bankOnly: false,
  });

  const rows = await this.all<LedgerReportRowDb>(
    query.sql,
    query.bindings,
  );

  const receiptRows: ReceiptsAndPaymentsSectionRow[] = [];
  const paymentRows: ReceiptsAndPaymentsSectionRow[] = [];

  for (const row of rows) {
    const debit = Number(row.debit || 0);
    const credit = Number(row.credit || 0);
    const amount = debit > 0 ? debit : credit;

    if (amount === 0) {
      continue;
    }

    const accountType = String(row.account_type || "").toUpperCase();
    const accountId = String(row.account_id || "").toUpperCase();
    const accountName = String(row.account_name || "").toUpperCase();
    const value = `${accountType} ${accountId} ${accountName}`;

    const isCashOrBank =
      value.includes("CASH") || value.includes("BANK");

    if (!isCashOrBank) {
      continue;
    }

    const mapped: ReceiptsAndPaymentsSectionRow = {
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: isCashOrBank ? "CASH_OR_BANK" : row.account_type,
      amount,
    };

    if (debit > 0) {
      receiptRows.push(mapped);
    } else if (credit > 0) {
      paymentRows.push(mapped);
    }
  }

  const totalReceipts = receiptRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const totalPayments = paymentRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  return {
    reportInfo: {
      ...reportInfo({
        code: "RECEIPTS_AND_PAYMENTS",
        title: "Receipts & Payments",
        organizationId: params.organizationId,
        financialYearId: params.filters.financialYearId,
        generatedAt: params.generatedAt,
        isBalanced: null,
      }),
      period: periodLabel(params.filters),
    },
    filters: params.filters,
    summary: {
      openingBalance: 0,
      totalReceipts,
      totalPayments,
      closingBalance: totalReceipts - totalPayments,
    },
    data: {
      receipts: {
        title: "Receipts",
        total: totalReceipts,
        rows: receiptRows,
      },
      payments: {
        title: "Payments",
        total: totalPayments,
        rows: paymentRows,
      },
    },
    capabilities: capabilities(),
  };
}


async getCashFlow(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}): Promise<CashFlowReport> {
  const query = LedgerReportQueryBuilder.buildTrialBalanceQuery(params);
  const rows = await this.all<TrialBalanceRowDb>(query.sql, query.bindings);

  const operatingRows: CashFlowSectionRow[] = [];
  const investingRows: CashFlowSectionRow[] = [];
  const financingRows: CashFlowSectionRow[] = [];

  const classifyAccount = (row: TrialBalanceRowDb): string => {
    const accountType = String(row.account_type || "").toUpperCase();
    const accountId = String(row.account_id || "").toUpperCase();
    const accountName = String(row.account_name || "").toUpperCase();
    const value = `${accountType} ${accountId} ${accountName}`;

    if (
      value.includes("INCOME") ||
      value.includes("REVENUE") ||
      value.includes("SALES") ||
      value.includes("EXPENSE") ||
      value.includes("PURCHASE") ||
      value.includes("COST") ||
      value.includes("OPERATING") ||
      value.includes("RECEIVABLE") ||
      value.includes("PAYABLE") ||
      value.includes("INPUT_TAX") ||
      value.includes("OUTPUT_TAX") ||
      value.includes("TDS")
    ) {
      return "OPERATING";
    }

    if (
      value.includes("FIXED") ||
      value.includes("INVESTMENT") ||
      value.includes("FURNITURE") ||
      value.includes("EQUIPMENT") ||
      value.includes("PROPERTY") ||
      value.includes("PLANT")
    ) {
      return "INVESTING";
    }

    if (
      value.includes("CAPITAL") ||
      value.includes("EQUITY") ||
      value.includes("LOAN") ||
      value.includes("BORROWING") ||
      value.includes("RESERVE") ||
      value.includes("SURPLUS")
    ) {
      return "FINANCING";
    }

    return "OPERATING";
  };

  for (const row of rows) {
    const amount = Math.abs(Number(row.closing_balance || 0));

    if (amount === 0) {
      continue;
    }

    const section = classifyAccount(row);

    const mapped: CashFlowSectionRow = {
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: section,
      amount,
    };

    if (section === "OPERATING") {
      operatingRows.push(mapped);
    } else if (section === "INVESTING") {
      investingRows.push(mapped);
    } else if (section === "FINANCING") {
      financingRows.push(mapped);
    }
  }

  const operatingCashFlow = operatingRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const investingCashFlow = investingRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const financingCashFlow = financingRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  return {
    reportInfo: {
      ...reportInfo({
        code: "CASH_FLOW",
        title: "Cash Flow",
        organizationId: params.organizationId,
        financialYearId: params.filters.financialYearId,
        generatedAt: params.generatedAt,
        isBalanced: null,
      }),
      period: periodLabel(params.filters),
    },
    filters: params.filters,
    summary: {
      operatingCashFlow,
      investingCashFlow,
      financingCashFlow,
      netCashFlow:
        operatingCashFlow + investingCashFlow + financingCashFlow,
    },
    data: {
      operatingActivities: {
        title: "Operating Activities",
        total: operatingCashFlow,
        rows: operatingRows,
      },
      investingActivities: {
        title: "Investing Activities",
        total: investingCashFlow,
        rows: investingRows,
      },
      financingActivities: {
        title: "Financing Activities",
        total: financingCashFlow,
        rows: financingRows,
      },
    },
    capabilities: capabilities(),
  };
}

async getFundsFlow(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}): Promise<FundsFlowReport> {
  const query = LedgerReportQueryBuilder.buildTrialBalanceQuery(params);
  const rows = await this.all<TrialBalanceRowDb>(query.sql, query.bindings);

  const sourceRows: FundsFlowSectionRow[] = [];
  const applicationRows: FundsFlowSectionRow[] = [];

  for (const row of rows) {
    const balance = Number(row.closing_balance || 0);
    const amount = Math.abs(balance);

    if (amount === 0) {
      continue;
    }

    const mapped: FundsFlowSectionRow = {
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: row.account_type,
      amount,
    };

    if (balance < 0) {
      sourceRows.push(mapped);
    } else {
      applicationRows.push(mapped);
    }
  }

  const sourcesTotal = sourceRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  const applicationsTotal = applicationRows.reduce(
    (sum, row) => sum + row.amount,
    0,
  );

  return {
    reportInfo: {
      ...reportInfo({
        code: "FUNDS_FLOW",
        title: "Funds Flow",
        organizationId: params.organizationId,
        financialYearId: params.filters.financialYearId,
        generatedAt: params.generatedAt,
        isBalanced: null,
      }),
      period: periodLabel(params.filters),
    },
    filters: params.filters,
    summary: {
      sourcesTotal,
      applicationsTotal,
      netMovement: sourcesTotal - applicationsTotal,
    },
    data: {
      sources: {
        title: "Sources of Funds",
        total: sourcesTotal,
        rows: sourceRows,
      },
      applications: {
        title: "Application of Funds",
        total: applicationsTotal,
        rows: applicationRows,
      },
    },
    capabilities: capabilities(),
  };
}

async getSchedules(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}): Promise<SchedulesReport> {
  const query = LedgerReportQueryBuilder.buildTrialBalanceQuery(params);
  const rows = await this.all<TrialBalanceRowDb>(query.sql, query.bindings);

  const sectionMap = new Map<string, ScheduleRow[]>();

  const classifyAccount = (row: TrialBalanceRowDb): string => {
    const accountType = String(row.account_type || "").toUpperCase();
    const accountId = String(row.account_id || "").toUpperCase();
    const accountName = String(row.account_name || "").toUpperCase();
    const value = `${accountType} ${accountId} ${accountName}`;

    if (value.includes("ASSET") || value.includes("CASH") || value.includes("BANK") || value.includes("RECEIVABLE") || value.includes("INPUT_TAX")) return "Assets";
    if (value.includes("LIABILITY") || value.includes("PAYABLE") || value.includes("OUTPUT_TAX") || value.includes("TDS")) return "Liabilities";
    if (value.includes("EQUITY") || value.includes("CAPITAL") || value.includes("RESERVE") || value.includes("SURPLUS")) return "Equity";
    if (value.includes("INCOME") || value.includes("REVENUE") || value.includes("SALES")) return "Income";
    if (value.includes("EXPENSE") || value.includes("PURCHASE") || value.includes("COST")) return "Expenses";

    const balance = Number(row.closing_balance || 0);
    return balance >= 0 ? "Assets" : "Liabilities";
  };

  for (const row of rows) {
    const closingBalance = Number(row.closing_balance || 0);

    if (closingBalance === 0) {
      continue;
    }

    const sectionTitle = classifyAccount(row);

    const mapped: ScheduleRow = {
      accountId: row.account_id,
      accountCode: row.account_code,
      accountName: row.account_name,
      accountType: sectionTitle,
      debit: Number(row.total_debit || 0),
      credit: Number(row.total_credit || 0),
      closingBalance,
    };

    const existingRows = sectionMap.get(sectionTitle) ?? [];
    existingRows.push(mapped);
    sectionMap.set(sectionTitle, existingRows);
  }

  const sections: ScheduleSection[] = Array.from(sectionMap.entries()).map(
    ([title, sectionRows]) => {
      const totalDebit = sectionRows.reduce((sum, row) => sum + row.debit, 0);
      const totalCredit = sectionRows.reduce((sum, row) => sum + row.credit, 0);
      const closingBalance = sectionRows.reduce(
        (sum, row) => sum + row.closingBalance,
        0,
      );

      return {
        title,
        totalDebit,
        totalCredit,
        closingBalance,
        rows: sectionRows,
      };
    },
  );

  const totalDebit = sections.reduce(
    (sum, section) => sum + section.totalDebit,
    0,
  );

  const totalCredit = sections.reduce(
    (sum, section) => sum + section.totalCredit,
    0,
  );

  const netClosingBalance = sections.reduce(
    (sum, section) => sum + section.closingBalance,
    0,
  );

  return {
    reportInfo: {
      ...reportInfo({
        code: "SCHEDULES",
        title: "Schedules",
        organizationId: params.organizationId,
        financialYearId: params.filters.financialYearId,
        generatedAt: params.generatedAt,
        isBalanced: null,
      }),
      period: periodLabel(params.filters),
    },
    filters: params.filters,
    summary: {
      totalSections: sections.length,
      totalDebit,
      totalCredit,
      netClosingBalance,
    },
    data: {
      sections,
    },
    capabilities: capabilities(),
  };
}

async getStatutoryReportRows(params: {
  financeTenantId: string;
  organizationId: string;
  reportCode: string;
  fromDate: string;
  toDate: string;
}) {
  return this.all<StatutoryReportRowDb>(
    `
    SELECT
      report_code,
      schedule_code,
      bucket_code,
      line_code,

      SUM(taxable_value)    AS taxable_value,
      SUM(igst_amount)      AS igst_amount,
      SUM(cgst_amount)      AS cgst_amount,
      SUM(sgst_amount)      AS sgst_amount,
      SUM(utgst_amount)     AS utgst_amount,
      SUM(cess_amount)      AS cess_amount,
      SUM(total_tax_amount) AS total_tax_amount,
      SUM(gross_amount)     AS gross_amount

    FROM finance_reporting_rows

    WHERE finance_tenant_id = ?
      AND organization_id = ?
      AND report_code = ?
      AND transaction_date BETWEEN ? AND ?

    GROUP BY
      report_code,
      schedule_code,
      bucket_code,
      line_code

    ORDER BY
      schedule_code,
      bucket_code,
      line_code
    `,
    [
      params.financeTenantId,
      params.organizationId,
      params.reportCode,
      params.fromDate,
      params.toDate,
    ],
  );
}

async getPartyGstSummaryRows(params: {
  financeTenantId: string;
  organizationId: string;
  reportCode: string;
  partyRole: string;
  fromDate: string;
  toDate: string;
}) {
  return this.all<PartyGstSummaryRowDb>(
    `
    SELECT
      party_id,
      party_type,
      party_role,
      COUNT(DISTINCT source_document_id) AS invoice_count,
      SUM(taxable_value) AS taxable_value,
      SUM(igst_amount) AS igst_amount,
      SUM(cgst_amount) AS cgst_amount,
      SUM(sgst_amount) AS sgst_amount,
      SUM(utgst_amount) AS utgst_amount,
      SUM(cess_amount) AS cess_amount,
      SUM(total_tax_amount) AS total_tax_amount
    FROM finance_reporting_rows
    WHERE finance_tenant_id = ?
      AND organization_id = ?
      AND report_code = ?
      AND party_role = ?
      AND transaction_date BETWEEN ? AND ?
    GROUP BY party_id, party_type, party_role
    ORDER BY party_id
    `,
    [
      params.financeTenantId,
      params.organizationId,
      params.reportCode,
      params.partyRole,
      params.fromDate,
      params.toDate,
    ],
  );
}
}