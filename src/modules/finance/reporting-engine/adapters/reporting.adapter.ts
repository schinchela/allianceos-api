import type {
  AccountLedgerReport,
  BankBookReport,
  CashBookReport,
  DayBookReport,
  GeneralLedgerReport,
  TrialBalanceReport,
} from "../entities/reporting.types";

export interface ReportingAdapterContext {
  countryCode?: string;
  industryCode?: string;
  customerCode?: string;
}

export interface ReportingAdapter {
  formatTrialBalance?(
    report: TrialBalanceReport,
    context: ReportingAdapterContext,
  ): Promise<TrialBalanceReport>;

  formatGeneralLedger?(
    report: GeneralLedgerReport,
    context: ReportingAdapterContext,
  ): Promise<GeneralLedgerReport>;

  formatAccountLedger?(
    report: AccountLedgerReport,
    context: ReportingAdapterContext,
  ): Promise<AccountLedgerReport>;

  formatDayBook?(
    report: DayBookReport,
    context: ReportingAdapterContext,
  ): Promise<DayBookReport>;

  formatCashBook?(
    report: CashBookReport,
    context: ReportingAdapterContext,
  ): Promise<CashBookReport>;

  formatBankBook?(
    report: BankBookReport,
    context: ReportingAdapterContext,
  ): Promise<BankBookReport>;
}