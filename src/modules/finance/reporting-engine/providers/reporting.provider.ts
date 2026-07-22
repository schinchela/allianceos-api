import type {
  FinanceReportCode,
  FinanceReportFilter,
} from "../entities/reporting.types";

export interface ReportFilterDefinition {
  readonly key: keyof FinanceReportFilter;
  readonly label: string;
  readonly type:
    | "text"
    | "date"
    | "account"
    | "party"
    | "financialYear";
  readonly required: boolean;
}

export interface ReportProviderDefinition {
  readonly code: FinanceReportCode;
  readonly title: string;
  readonly description: string;
  readonly supportsExport: boolean;
  readonly supportsPrint: boolean;
  readonly filters: readonly ReportFilterDefinition[];
}

export interface ReportProviderContext {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  filters: FinanceReportFilter;
  generatedAt: string;
}

export interface ReportingProvider<TReport = unknown> {
  definition: ReportProviderDefinition;
  generate(context: ReportProviderContext): Promise<TReport>;
}