import { ReportingEngineRules } from "../business-rules/reporting.engine.rules";
import type { TrialBalanceReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class TrialBalanceProvider implements ReportingProvider<TrialBalanceReport> {
  definition = {
    code: "TRIAL_BALANCE",
    title: "Trial Balance",
    description: "Shows debit and credit balances grouped by ledger account.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      { key: "financialYearId", label: "Financial Year", type: "financialYear", required: false },
      { key: "fromDate", label: "From Date", type: "date", required: false },
      { key: "toDate", label: "To Date", type: "date", required: false },
    ],
  } as const;

  constructor(private readonly repository: ReportingRepository) {}

  async generate(context: ReportProviderContext): Promise<TrialBalanceReport> {
    const report = await this.repository.getTrialBalance(context);
    ReportingEngineRules.ensureTrialBalanceBalanced(report);
    return report;
  }
}