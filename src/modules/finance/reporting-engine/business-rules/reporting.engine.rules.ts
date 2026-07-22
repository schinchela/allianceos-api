import type {
  DayBookReport,
  FinanceReportFilter,
  GeneralLedgerReport,
  TrialBalanceReport,
} from "../entities/reporting.types";

export class ReportingEngineRules {
  static validateDateRange(filters: FinanceReportFilter): void {
    if (
      filters.fromDate &&
      filters.toDate &&
      filters.fromDate > filters.toDate
    ) {
      throw new Error("From date cannot be after to date.");
    }
  }

  static ensureTrialBalanceBalanced(report: TrialBalanceReport): void {
    if (!report.summary.isBalanced) {
      throw new Error("Trial Balance is not balanced.");
    }
  }

  static ensureDayBookBalanced(report: DayBookReport): void {
    if (!report.summary.isBalanced) {
      throw new Error("Day Book is not balanced.");
    }
  }

  static ensureGeneralLedgerValid(report: GeneralLedgerReport): void {
    if (
      Number(report.summary.totalDebit || 0) < 0 ||
      Number(report.summary.totalCredit || 0) < 0
    ) {
      throw new Error("General Ledger totals are invalid.");
    }
  }

  static ensureLedgerSummary(
    opening: number,
    debits: number,
    credits: number,
    closing: number,
  ): void {
    const expected = opening + debits - credits;

    if (Math.abs(expected - closing) > 0.0001) {
      throw new Error("Ledger summary does not reconcile.");
    }
  }
}