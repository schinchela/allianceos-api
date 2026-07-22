import type { FinanceReportCode } from "../entities/reporting.types";
import type {
  ReportProviderDefinition,
  ReportingProvider,
} from "../providers/reporting.provider";

export class ReportingRegistry {
  private readonly providers = new Map<FinanceReportCode, ReportingProvider>();

  register(provider: ReportingProvider): void {
    this.providers.set(provider.definition.code, provider);
  }

  resolve(code: FinanceReportCode): ReportingProvider {
    const provider = this.providers.get(code);

    if (!provider) {
      throw new Error(`Report provider not registered: ${code}`);
    }

    return provider;
  }

  listDefinitions(): ReportProviderDefinition[] {
    return Array.from(this.providers.values()).map(
      (provider) => provider.definition,
    );
  }
}