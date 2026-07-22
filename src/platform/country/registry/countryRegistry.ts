import type { CountryAdapter } from "../sdk/countryAdapter";

class CountryRegistry {
  private readonly adapters = new Map<string, CountryAdapter>();

  register(adapter: CountryAdapter): void {
    this.adapters.set(
      adapter.country.code.toUpperCase(),
      adapter,
    );
  }

  has(countryCode: string): boolean {
    return this.adapters.has(countryCode.toUpperCase());
  }

  get(countryCode: string): CountryAdapter {
    const adapter = this.adapters.get(
      countryCode.toUpperCase(),
    );

    if (!adapter) {
      throw new Error(
        `Country adapter '${countryCode}' is not registered.`,
      );
    }

    return adapter;
  }

  list(): CountryAdapter[] {
    return [...this.adapters.values()].sort((a, b) =>
      a.country.name.localeCompare(b.country.name),
    );
  }
}

export const countryRegistry = new CountryRegistry();