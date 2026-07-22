import type { SchedulesReport } from "../entities/reporting.types";
import type { ReportingRepository } from "../repositories/reporting.repository";
import type {
  ReportProviderContext,
  ReportingProvider,
} from "./reporting.provider";

export class SchedulesProvider implements ReportingProvider<SchedulesReport> {
  definition = {
    code: "SCHEDULES",
    title: "Schedules",
    description:
      "Supporting account schedules grouped by account classification for the selected reporting period.",
    supportsExport: true,
    supportsPrint: true,
    filters: [
      {
        key: "financialYearId",
        label: "Financial Year",
        type: "financialYear",
        required: false,
      },
      {
        key: "fromDate",
        label: "From Date",
        type: "date",
        required: false,
      },
      {
        key: "toDate",
        label: "To Date",
        type: "date",
        required: false,
      },
    ],
  } as const;

  constructor(private readonly repository: ReportingRepository) {}

  async generate(context: ReportProviderContext): Promise<SchedulesReport> {
    return this.repository.getSchedules(context);
  }
}