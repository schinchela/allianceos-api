import type { ReportingAdapter } from "./reporting.adapter";

export const defaultReportingAdapter: ReportingAdapter = {
  async formatTrialBalance(report) {
    return report;
  },

  async formatGeneralLedger(report) {
    return report;
  },

  async formatAccountLedger(report) {
    return report;
  },

  async formatDayBook(report) {
    return report;
  },

  async formatCashBook(report) {
    return report;
  },

  async formatBankBook(report) {
    return report;
  },
};