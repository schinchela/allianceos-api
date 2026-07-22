import { BaseFinanceService } from "../../shared/base/BaseFinanceService";
import type { ReportingAdapter } from "../adapters/reporting.adapter";
import { defaultReportingAdapter } from "../adapters/default.reporting.adapter";
import { ReportingEngineRules } from "../business-rules/reporting.engine.rules";
import type {
  BalanceSheetReport,
  BankBookReport,
  CashBookReport,
  CashFlowReport,
  DayBookReport,
  FinanceReportCode,
  FinanceReportFilter,
  FundsFlowReport,
  GeneralLedgerReport,
  IncomeAndExpenditureReport,
  ProfitAndLossReport,
  ReceiptsAndPaymentsReport,
  SchedulesReport,
  TrialBalanceReport,
  Gstr3bReport,
  Gstr1Report,
  PurchaseRegisterReport,
  ItcRegisterReport,
  SalesRegisterReport,
  VendorGstSummaryReport,
  CustomerGstSummaryReport,
} from "../entities/reporting.types";

import { ComparativeTrialBalanceProvider } from "../providers/comparativeTrialBalance.provider";

import { AccountLedgerProvider } from "../providers/accountLedger.provider";
import { BalanceSheetProvider } from "../providers/balanceSheet.provider";
import { BankBookProvider } from "../providers/bankBook.provider";
import { CashBookProvider } from "../providers/cashBook.provider";
import { CashFlowProvider } from "../providers/cashFlow.provider";
import { DayBookProvider } from "../providers/dayBook.provider";
import { FundsFlowProvider } from "../providers/fundsFlow.provider";
import { GeneralLedgerProvider } from "../providers/generalLedger.provider";
import { IncomeAndExpenditureProvider } from "../providers/incomeAndExpenditure.provider";
import { ProfitAndLossProvider } from "../providers/profitAndLoss.provider";
import { ReceiptsAndPaymentsProvider } from "../providers/receiptsAndPayments.provider";
import { ReportingProvider } from "../providers/reporting.provider";
import { SchedulesProvider } from "../providers/schedules.provider";
import { TrialBalanceProvider } from "../providers/trialBalance.provider";
import { ReportingRegistry } from "../registry/reporting.registry";
import { ReportingRepository } from "../repositories/reporting.repository";
import { Gstr3bProvider } from "../providers/gstr3b.provider";
import { Gstr1Provider } from "../providers/gstr1.provider";
import { PurchaseRegisterProvider } from "../providers/purchaseRegister.provider";
import { ItcRegisterProvider } from "../providers/itcRegister.provider";
import { SalesRegisterProvider } from "../providers/salesRegister.provider";
import { VendorGstSummaryProvider } from "../providers/vendorGstSummary.provider";
import { CustomerGstSummaryProvider } from "../providers/customerGstSummary.provider";
import { ComparativeBalanceSheetProvider } from "../providers/comparativeBalanceSheet.provider";
import { ComparativeProfitAndLossProvider } from "../providers/comparativeProfitAndLoss.provider";
import { CommonSizeBalanceSheetProvider } from "../providers/commonSizeBalanceSheet.provider";
import { CommonSizeProfitAndLossProvider } from "../providers/commonSizeProfitAndLoss.provider";
import { RatioAnalysisProvider } from "../providers/ratioAnalysis.provider";
import { TrendAnalysisProvider } from "../providers/trendAnalysis.provider";
import { MonthlyTrialBalanceProvider } from "../providers/monthlyTrialBalance.provider";
import { MonthlyBalanceSheetProvider } from "../providers/monthlyBalanceSheet.provider";
import { MonthlyProfitAndLossProvider } from "../providers/monthlyProfitAndLoss.provider";
import { QuarterlyTrialBalanceProvider } from "../providers/quarterlyTrialBalance.provider";
import { QuarterlyBalanceSheetProvider } from "../providers/quarterlyBalanceSheet.provider";
import { QuarterlyProfitAndLossProvider } from "../providers/quarterlyProfitAndLoss.provider";
import { MultiYearBalanceSheetProvider } from "../providers/multiYearBalanceSheet.provider";
import { MultiYearProfitAndLossProvider } from "../providers/multiYearProfitAndLoss.provider";

export class ReportingService extends BaseFinanceService {
  private readonly registry: ReportingRegistry;

  constructor(
    private readonly repository: ReportingRepository,
    private readonly adapter: ReportingAdapter = defaultReportingAdapter,
  ) {
    super();

    this.registry = new ReportingRegistry();

    this.registry.register(new TrialBalanceProvider(this.repository));
    this.registry.register(new DayBookProvider(this.repository));
    this.registry.register(new GeneralLedgerProvider(this.repository));
    this.registry.register(new AccountLedgerProvider(this.repository));
    this.registry.register(new CashBookProvider(this.repository));
    this.registry.register(new BankBookProvider(this.repository));

    this.registry.register(new BalanceSheetProvider(this.repository));
    this.registry.register(new ProfitAndLossProvider(this.repository));
    this.registry.register(new IncomeAndExpenditureProvider(this.repository));
    this.registry.register(new ReceiptsAndPaymentsProvider(this.repository));
    this.registry.register(new CashFlowProvider(this.repository));
    this.registry.register(new FundsFlowProvider(this.repository));
    this.registry.register(new SchedulesProvider(this.repository));
    this.registry.register(new Gstr3bProvider(this.repository));
    this.registry.register(new Gstr1Provider(this.repository));
    this.registry.register(new PurchaseRegisterProvider(this.repository));
    this.registry.register(new ItcRegisterProvider(this.repository));
    this.registry.register(new SalesRegisterProvider(this.repository));
    this.registry.register(new VendorGstSummaryProvider(this.repository));
    this.registry.register(new CustomerGstSummaryProvider(this.repository));
    this.registry.register(new ComparativeTrialBalanceProvider(this.repository));
    this.registry.register(new ComparativeBalanceSheetProvider(this.repository));
    this.registry.register(new ComparativeProfitAndLossProvider(this.repository));
    this.registry.register(new CommonSizeBalanceSheetProvider(this.repository));
    this.registry.register(new CommonSizeProfitAndLossProvider(this.repository));
    this.registry.register(new RatioAnalysisProvider(this.repository));
    this.registry.register(new TrendAnalysisProvider(this.repository));
    this.registry.register(new MonthlyTrialBalanceProvider(this.repository));
    this.registry.register(new MonthlyBalanceSheetProvider(this.repository));
    this.registry.register(new MonthlyProfitAndLossProvider(this.repository));
    this.registry.register(new QuarterlyTrialBalanceProvider(this.repository));
    this.registry.register(new QuarterlyBalanceSheetProvider(this.repository));
    this.registry.register(new QuarterlyProfitAndLossProvider(this.repository));
    this.registry.register(new MultiYearBalanceSheetProvider(this.repository));
    this.registry.register(new MultiYearProfitAndLossProvider(this.repository));
    
  



  }

  async generate<TReport = unknown>(params: {
    code: FinanceReportCode;
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<TReport> {
    ReportingEngineRules.validateDateRange(params.filters);

    const provider: ReportingProvider<TReport> = this.registry.resolve(
      params.code,
    ) as ReportingProvider<TReport>;

    const report = await provider.generate({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      filters: params.filters,
      generatedAt: this.now(),
    });

    return this.applyAdapter(params.code, report);
  }

  async getTrialBalance(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<TrialBalanceReport> {
    return this.generate<TrialBalanceReport>({
      code: "TRIAL_BALANCE",
      ...params,
    });
  }

  async getDayBook(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<DayBookReport> {
    return this.generate<DayBookReport>({
      code: "DAY_BOOK",
      ...params,
    });
  }

  async getGeneralLedger(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<GeneralLedgerReport> {
    return this.generate<GeneralLedgerReport>({
      code: "GENERAL_LEDGER",
      ...params,
    });
  }

  async getBalanceSheet(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<BalanceSheetReport> {
    return this.generate<BalanceSheetReport>({
      code: "BALANCE_SHEET",
      ...params,
    });
  }

  async getProfitAndLoss(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<ProfitAndLossReport> {
    return this.generate<ProfitAndLossReport>({
      code: "PROFIT_AND_LOSS",
      ...params,
    });
  }

  async getIncomeAndExpenditure(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<IncomeAndExpenditureReport> {
    return this.generate<IncomeAndExpenditureReport>({
      code: "INCOME_AND_EXPENDITURE",
      ...params,
    });
  }

  async getReceiptsAndPayments(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<ReceiptsAndPaymentsReport> {
    return this.generate<ReceiptsAndPaymentsReport>({
      code: "RECEIPTS_AND_PAYMENTS",
      ...params,
    });
  }

  async getCashFlow(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<CashFlowReport> {
    return this.generate<CashFlowReport>({
      code: "CASH_FLOW",
      ...params,
    });
  }

  async getFundsFlow(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<FundsFlowReport> {
    return this.generate<FundsFlowReport>({
      code: "FUNDS_FLOW",
      ...params,
    });
  }

  async getSchedules(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: FinanceReportFilter;
  }): Promise<SchedulesReport> {
    return this.generate<SchedulesReport>({
      code: "SCHEDULES",
      ...params,
    });
  }

  async getGstr3b(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<Gstr3bReport> {
  return this.generate<Gstr3bReport>({
    code: "GSTR3B",
    ...params,
  });
}

async getGstr1(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<Gstr1Report> {
  return this.generate<Gstr1Report>({
    code: "GSTR1",
    ...params,
  });
}

  private async applyAdapter<TReport>(
    code: FinanceReportCode,
    report: TReport,
  ): Promise<TReport> {
    if (code === "TRIAL_BALANCE" && this.adapter.formatTrialBalance) {
      return this.adapter.formatTrialBalance(
        report as TrialBalanceReport,
        {},
      ) as Promise<TReport>;
    }

    if (code === "DAY_BOOK" && this.adapter.formatDayBook) {
      return this.adapter.formatDayBook(
        report as DayBookReport,
        {},
      ) as Promise<TReport>;
    }

    return report;
  }

  listReports() {
    return this.registry.listDefinitions();
  }

async getPurchaseRegister(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<PurchaseRegisterReport> {
  return this.generate<PurchaseRegisterReport>({
    code: "PURCHASE_REGISTER",
    ...params,
  });
}

async getItcRegister(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<ItcRegisterReport> {
  return this.generate<ItcRegisterReport>({
    code: "ITC_REGISTER",
    ...params,
  });
}

async getSalesRegister(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<SalesRegisterReport> {
  return this.generate<SalesRegisterReport>({
    code: "SALES_REGISTER",
    ...params,
  });
}
async getVendorGstSummary(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<VendorGstSummaryReport> {
  return this.generate<VendorGstSummaryReport>({
    code: "VENDOR_GST_SUMMARY",
    ...params,
  });
}
async getCustomerGstSummary(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
}): Promise<CustomerGstSummaryReport> {
  return this.generate<CustomerGstSummaryReport>({
    code: "CUSTOMER_GST_SUMMARY",
    ...params,
  });
}
}