export type FinanceReportCode =
  | "TRIAL_BALANCE"
  | "GENERAL_LEDGER"
  | "ACCOUNT_LEDGER"
  | "DAY_BOOK"
  | "CASH_BOOK"
  | "BANK_BOOK"
  | "BALANCE_SHEET"
  | "PROFIT_AND_LOSS"
  | "INCOME_AND_EXPENDITURE"
  | "RECEIPTS_AND_PAYMENTS"
  | "CASH_FLOW"
  | "FUNDS_FLOW"
  | "SCHEDULES"
  | "SALES_REGISTER"
  | "PURCHASE_REGISTER"
  | "ITC_REGISTER"
  | "VENDOR_GST_SUMMARY"
  | "CUSTOMER_GST_SUMMARY"
  | "GSTR1"
  | "GSTR3B"
  | "GSTR2A"
  | "GSTR2B"
  | "GSTR9"
  | "GST_RECONCILIATION"
  | "COMPARATIVE_TRIAL_BALANCE"
  | "COMPARATIVE_BALANCE_SHEET"
  | "COMPARATIVE_PROFIT_AND_LOSS"
  | "RATIO_ANALYSIS"
  | "COMMON_SIZE_BALANCE_SHEET"
  | "COMMON_SIZE_PROFIT_AND_LOSS"
  | "TREND_ANALYSIS"
  | "MANAGEMENT_DASHBOARD"
  | "MONTHLY_TRIAL_BALANCE"
  | "MONTHLY_BALANCE_SHEET"
  | "MONTHLY_PROFIT_AND_LOSS"
  | "QUARTERLY_TRIAL_BALANCE"
  | "QUARTERLY_BALANCE_SHEET"
  | "QUARTERLY_PROFIT_AND_LOSS"
  | "MULTI_YEAR_BALANCE_SHEET"
  | "MULTI_YEAR_PROFIT_AND_LOSS";
  

export interface FinanceReportFilter {
  organizationId: string;
  financialYearId?: string | null;
  fromDate?: string | null;
  toDate?: string | null;
  accountId?: string | null;
  partyId?: string | null;
}

export interface FinanceReportInfo {
  code: FinanceReportCode;
  title: string;
  organizationId: string;
  financialYearId: string | null;
  period: string | null;
  generatedAt: string;
  generatedBy: string | null;
  currency: string;
  isBalanced: boolean | null;
}

export interface FinanceReportCapabilities {
  pdf: boolean;
  excel: boolean;
  csv: boolean;
  print: boolean;
  drillDown: boolean;
}

export interface FinanceReportEnvelope<TSummary, TData> {
  reportInfo: FinanceReportInfo;
  filters: FinanceReportFilter;
  summary: TSummary;
  data: TData;
  capabilities: FinanceReportCapabilities;
}

export interface TrialBalanceRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  debitBalance: number;
  creditBalance: number;
}

export interface TrialBalanceSummary {
  totalDebit: number;
  totalCredit: number;
  difference: number;
  isBalanced: boolean;
}

export interface TrialBalanceData {
  rows: TrialBalanceRow[];
}

export type TrialBalanceReport = FinanceReportEnvelope<
  TrialBalanceSummary,
  TrialBalanceData
>;

export interface DayBookRow {
  postingRequestId: string;
  transactionDate: string;
  referenceNumber: string | null;
  narration: string | null;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  debit: number;
  credit: number;
}

export interface DayBookSummary {
  totalDebit: number;
  totalCredit: number;
  difference: number;
  isBalanced: boolean;
}

export interface DayBookData {
  transactions: DayBookRow[];
}

export type DayBookReport = FinanceReportEnvelope<DayBookSummary, DayBookData>;

export interface LedgerReportRow {
  ledgerEntryId: string;
  postingRequestId: string;
  transactionDate: string;
  referenceNumber: string | null;
  narration: string | null;
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  partyId: string | null;
  debit: number;
  credit: number;
  runningBalance: number;
}

export interface LedgerReportSummary {
  openingBalance: number;
  closingBalance: number;
  totalDebit: number;
  totalCredit: number;
}

export interface LedgerReportData {
  entries: LedgerReportRow[];
}

export type GeneralLedgerReport = FinanceReportEnvelope<
  LedgerReportSummary,
  LedgerReportData
>;

export type AccountLedgerReport = FinanceReportEnvelope<
  LedgerReportSummary,
  LedgerReportData
>;

export interface CashBookSummary {
  openingCash: number;
  receipts: number;
  payments: number;
  closingCash: number;
}

export interface CashBookData {
  entries: LedgerReportRow[];
}

export type CashBookReport = FinanceReportEnvelope<
  CashBookSummary,
  CashBookData
>;

export interface BankBookSummary {
  openingBank: number;
  receipts: number;
  payments: number;
  closingBank: number;
}

export interface BankBookData {
  entries: LedgerReportRow[];
}

export type BankBookReport = FinanceReportEnvelope<
  BankBookSummary,
  BankBookData
>;

export interface BalanceSheetSectionRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
}

export interface BalanceSheetSection {
  title: string;
  total: number;
  rows: BalanceSheetSectionRow[];
}

export interface BalanceSheetSummary {
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  difference: number;
  isBalanced: boolean;
}

export interface BalanceSheetData {
  assets: BalanceSheetSection;
  liabilities: BalanceSheetSection;
  equity: BalanceSheetSection;
}

export type BalanceSheetReport = FinanceReportEnvelope<
  BalanceSheetSummary,
  BalanceSheetData
>;
export interface ProfitAndLossSectionRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
}

export interface ProfitAndLossSection {
  title: string;
  total: number;
  rows: ProfitAndLossSectionRow[];
}

export interface ProfitAndLossSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
}

export interface ProfitAndLossData {
  income: ProfitAndLossSection;
  expenses: ProfitAndLossSection;
}

export type ProfitAndLossReport = FinanceReportEnvelope<
  ProfitAndLossSummary,
  ProfitAndLossData
>;
export interface IncomeAndExpenditureSectionRow {
  accountId: string;
  accountCode: string | null;
  accountName: string |null;
  accountType: string | null;
  amount: number;
}

export interface IncomeAndExpenditureSection {
  title: string;
  total: number;
  rows: IncomeAndExpenditureSectionRow[];
}

export interface IncomeAndExpenditureSummary {
  totalIncome: number;
  totalExpenditure: number;
  surplus: number;
}

export interface IncomeAndExpenditureData {
  income: IncomeAndExpenditureSection;
  expenditure: IncomeAndExpenditureSection;
}

export type IncomeAndExpenditureReport = FinanceReportEnvelope<
  IncomeAndExpenditureSummary,
  IncomeAndExpenditureData
>;
export interface ReceiptsAndPaymentsSectionRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
}

export interface ReceiptsAndPaymentsSection {
  title: string;
  total: number;
  rows: ReceiptsAndPaymentsSectionRow[];
}

export interface ReceiptsAndPaymentsSummary {
  openingBalance: number;
  totalReceipts: number;
  totalPayments: number;
  closingBalance: number;
}

export interface ReceiptsAndPaymentsData {
  receipts: ReceiptsAndPaymentsSection;
  payments: ReceiptsAndPaymentsSection;
}

export type ReceiptsAndPaymentsReport = FinanceReportEnvelope<
  ReceiptsAndPaymentsSummary,
  ReceiptsAndPaymentsData
>;

export interface CashFlowSectionRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
}

export interface CashFlowSection {
  title: string;
  total: number;
  rows: CashFlowSectionRow[];
}

export interface CashFlowSummary {
  operatingCashFlow: number;
  investingCashFlow: number;
  financingCashFlow: number;
  netCashFlow: number;
}

export interface CashFlowData {
  operatingActivities: CashFlowSection;
  investingActivities: CashFlowSection;
  financingActivities: CashFlowSection;
}

export type CashFlowReport = FinanceReportEnvelope<
  CashFlowSummary,
  CashFlowData
>;
export interface FundsFlowSectionRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  amount: number;
}

export interface FundsFlowSection {
  title: string;
  total: number;
  rows: FundsFlowSectionRow[];
}

export interface FundsFlowSummary {
  sourcesTotal: number;
  applicationsTotal: number;
  netMovement: number;
}

export interface FundsFlowData {
  sources: FundsFlowSection;
  applications: FundsFlowSection;
}

export type FundsFlowReport = FinanceReportEnvelope<
  FundsFlowSummary,
  FundsFlowData
>;

export interface ScheduleRow {
  accountId: string;
  accountCode: string | null;
  accountName: string | null;
  accountType: string | null;
  debit: number;
  credit: number;
  closingBalance: number;
}

export interface ScheduleSection {
  title: string;
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
  rows: ScheduleRow[];
}

export interface SchedulesSummary {
  totalSections: number;
  totalDebit: number;
  totalCredit: number;
  netClosingBalance: number;
}

export interface SchedulesData {
  sections: ScheduleSection[];
}

export type SchedulesReport = FinanceReportEnvelope<
  SchedulesSummary,
  SchedulesData
>

export interface StatutoryReportSummary {
  status: "DRAFT" | "READY" | "FILED";
  returnPeriod: string;
}

export type StatutoryReportEnvelope<TData> =
  FinanceReportEnvelope<
    StatutoryReportSummary,
    TData
  >;
  export interface Gstr3bTaxAmount {
  taxableValue: number;
  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;
  totalTaxAmount: number;
}

export interface Gstr3bSectionRow {
  sectionCode: string;
  sectionName: string;
  taxableValue: number;
  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;
  totalTaxAmount: number;
}

export interface Gstr3bData {
  outwardSupplies: Gstr3bSectionRow[];
  inwardSuppliesReverseCharge: Gstr3bSectionRow[];
  eligibleItc: Gstr3bSectionRow[];
  exemptNilNonGst: Gstr3bSectionRow[];
  interestAndLateFee: Gstr3bSectionRow[];
}

export type Gstr3bReport =
  StatutoryReportEnvelope<Gstr3bData>;
export interface Gstr1SectionRow {
  sectionCode: string;
  sectionName: string;
  taxableValue: number;
  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;
  totalTaxAmount: number;
}

export interface Gstr1Data {
  b2bInvoices: Gstr1SectionRow[];
  exportInvoices: Gstr1SectionRow[];
  creditDebitNotes: Gstr1SectionRow[];
  hsnSummary: Gstr1SectionRow[];
}

export type Gstr1Report =
  StatutoryReportEnvelope<Gstr1Data>;

  export interface PurchaseRegisterRow {
  sectionCode: string;
  sectionName: string;
  taxableValue: number;
  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;
  totalTaxAmount: number;
}

export interface PurchaseRegisterData {
  purchases: PurchaseRegisterRow[];
  reverseChargePurchases: PurchaseRegisterRow[];
  itcEligiblePurchases: PurchaseRegisterRow[];
  itcBlockedPurchases: PurchaseRegisterRow[];
}

export type PurchaseRegisterReport =
  StatutoryReportEnvelope<PurchaseRegisterData>;

export interface ItcRegisterRow {
  sectionCode: string;
  sectionName: string;

  taxableValue: number;

  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;

  totalTaxAmount: number;
}

export interface ItcRegisterData {
  eligibleItc: ItcRegisterRow[];
  reversedItc: ItcRegisterRow[];
  blockedItc: ItcRegisterRow[];
}

export type ItcRegisterReport =
  StatutoryReportEnvelope<ItcRegisterData>;
export interface SalesRegisterRow {
  sectionCode: string;
  sectionName: string;

  taxableValue: number;

  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;

  totalTaxAmount: number;
}

export interface SalesRegisterData {
  sales: SalesRegisterRow[];
}

export type SalesRegisterReport =
  StatutoryReportEnvelope<SalesRegisterData>;

export interface VendorGstSummaryRow {
  vendorId: string;
  vendorName: string;

  invoiceCount: number;

  taxableValue: number;

  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;

  totalTaxAmount: number;
}

export interface VendorGstSummaryData {
  vendors: VendorGstSummaryRow[];
}

export type VendorGstSummaryReport =
  StatutoryReportEnvelope<VendorGstSummaryData>;

export interface CustomerGstSummaryRow {
  customerId: string;
  customerName: string;

  invoiceCount: number;

  taxableValue: number;

  igstAmount: number;
  cgstAmount: number;
  sgstAmount: number;
  utgstAmount: number;
  cessAmount: number;

  totalTaxAmount: number;
}

export interface CustomerGstSummaryData {
  customers: CustomerGstSummaryRow[];
}

export type CustomerGstSummaryReport =
  StatutoryReportEnvelope<CustomerGstSummaryData>;