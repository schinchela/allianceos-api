import type {
  ComplianceAdapterInfo,
  ComplianceCalculationInput,
} from "../entities";
import type { ComplianceAdapter } from "../adapters";
import { DefaultComplianceAdapter } from "../adapters";

export class ComplianceAdapterRegistry {
  private readonly adapters = new Map<string, ComplianceAdapter>();
  private readonly defaultAdapter = new DefaultComplianceAdapter();

  register(adapter: ComplianceAdapter): void {
    this.adapters.set(adapter.info.adapterCode, adapter);
  }

  get(adapterCode: string): ComplianceAdapter | null {
    return this.adapters.get(adapterCode) ?? null;
  }

  list(): ComplianceAdapterInfo[] {
    return [
      ...Array.from(this.adapters.values()).map((adapter) => adapter.info),
      this.defaultAdapter.info,
    ];
  }

  resolve(input: ComplianceCalculationInput): ComplianceAdapter {
    const candidates = Array.from(this.adapters.values())
      .filter((adapter) => adapter.supports(input))
      .sort((a, b) => {
        const countryScoreA =
          a.info.countryCode === input.context.countryCode ? 1 : 0;
        const countryScoreB =
          b.info.countryCode === input.context.countryCode ? 1 : 0;

        return countryScoreB - countryScoreA;
      });

    return candidates[0] ?? this.defaultAdapter;
  }
}

export const complianceAdapterRegistry = new ComplianceAdapterRegistry();