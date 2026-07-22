import type {
  FinanceInitializationSummaryDto,
} from "../dto/initialization.dto";
import type {
  FinanceSeeder,
  FinanceSeederContext,
  FinanceSeederResult,
} from "../seeders/financeSeeder.types";
import { DefaultChartOfAccountsSeeder } from "../seeders/defaultChartOfAccounts.seeder";
import { DefaultNumberSeriesSeeder } from "../seeders/defaultNumberSeries.seeder";
import { DefaultVoucherTypesSeeder } from "../seeders/defaultVoucherTypes.seeder";

export interface FinanceInitializationCoordinatorResult {
  chartOfAccounts: FinanceInitializationSummaryDto;
  voucherTypes: FinanceInitializationSummaryDto;
  numberSeries: FinanceInitializationSummaryDto;
}

function emptySummary(): FinanceInitializationSummaryDto {
  return {
    created: 0,
    updated: 0,
    skipped: 0,
    warnings: [],
  };
}

function toSummary(result: FinanceSeederResult): FinanceInitializationSummaryDto {
  return {
    created: result.created,
    updated: result.updated,
    skipped: result.skipped,
    warnings: result.warnings,
  };
}

export class FinanceInitializationCoordinator {
  private readonly chartOfAccountsSeeder: FinanceSeeder;
  private readonly voucherTypesSeeder: FinanceSeeder;
  private readonly numberSeriesSeeder: FinanceSeeder;

  constructor(db: D1Database) {
    this.chartOfAccountsSeeder = DefaultChartOfAccountsSeeder.create(db);
    this.voucherTypesSeeder = DefaultVoucherTypesSeeder.create(db);
    this.numberSeriesSeeder = DefaultNumberSeriesSeeder.create(db);
  }

  async run(context: FinanceSeederContext): Promise<FinanceInitializationCoordinatorResult> {
    const result: FinanceInitializationCoordinatorResult = {
      chartOfAccounts: emptySummary(),
      voucherTypes: emptySummary(),
      numberSeries: emptySummary(),
    };

    if (this.shouldRun(context, "DEFAULT_CHART_OF_ACCOUNTS")) {
      result.chartOfAccounts = toSummary(await this.chartOfAccountsSeeder.seed(context));
    }

    if (this.shouldRun(context, "DEFAULT_VOUCHER_TYPES")) {
      result.voucherTypes = toSummary(await this.voucherTypesSeeder.seed(context));
    }

    if (this.shouldRun(context, "DEFAULT_NUMBER_SERIES")) {
      result.numberSeries = toSummary(await this.numberSeriesSeeder.seed(context));
    }

    return result;
  }

  private shouldRun(context: FinanceSeederContext, seederCode: string): boolean {
    if (context.templateCode === "NONE") {
      return false;
    }

    return context.templateCode === "DEFAULT" || context.templateCode === "ASSOCIATION" || seederCode.length > 0;
  }
}