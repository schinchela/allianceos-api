import {
  bootstrapIndiaStatutorySettlementProviders,
} from "./india";
import {
  statutorySettlementProviderRegistry,
} from "./statutorySettlementProviderRegistry";

export interface StatutorySettlementProviderCatalogItem {
  providerCode: string;
  countryCode: string;
  regime: string;
  displayName: string;
  capability:
    | "SETTLEMENT_INSTRUCTION";
  status: "ACTIVE";
}

const labels: Record<string, string> = {
  INDIA_DIRECT_TAX_TDS:
    "India Direct Tax — TDS",
  INDIA_DIRECT_TAX_TCS:
    "India Direct Tax — TCS",
  INDIA_GST:
    "India GST",
  INDIA_EPF:
    "India Employees' Provident Fund",
  INDIA_ESI:
    "India Employees' State Insurance",
  INDIA_PROFESSIONAL_TAX:
    "India Professional Tax",
  INDIA_LABOUR_WELFARE_FUND:
    "India Labour Welfare Fund",
  INDIA_BOCW:
    "India Building and Other Construction Workers Cess",
};

function regimeFromProviderCode(
  providerCode: string,
): string {
  return providerCode
    .replace(/^INDIA_/, "")
    .replaceAll("_", "-");
}

export function listStatutorySettlementProviders():
  StatutorySettlementProviderCatalogItem[] {
  bootstrapIndiaStatutorySettlementProviders();

  return statutorySettlementProviderRegistry
    .list()
    .map((provider) => ({
      providerCode:
        provider.providerCode,
      countryCode: "IN",
      regime:
        regimeFromProviderCode(
          provider.providerCode,
        ),
      displayName:
        labels[provider.providerCode] ||
        provider.providerCode,
      capability:
        "SETTLEMENT_INSTRUCTION" as const,
      status: "ACTIVE" as const,
    }))
    .sort((left, right) =>
      left.displayName.localeCompare(
        right.displayName,
      ),
    );
}
