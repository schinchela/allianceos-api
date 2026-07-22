import type {
  TaxDeterminationProvider,
} from "../contracts/taxDetermination.provider";
import type {
  TaxDeterminationRequest,
} from "../contracts/taxDetermination.types";

function registryKey(
  jurisdictionCode: string,
  taxRegimeCode: string,
): string {
  return `${jurisdictionCode.trim().toUpperCase()}::${taxRegimeCode.trim().toUpperCase()}`;
}

export class TaxDeterminationProviderRegistry {
  private readonly providers =
    new Map<string, TaxDeterminationProvider>();

  register(
    provider: TaxDeterminationProvider,
  ): void {
    const key = registryKey(
      provider.jurisdictionCode,
      provider.taxRegimeCode,
    );

    if (this.providers.has(key)) {
      throw new Error(
        `Tax determination provider already registered for ${key}.`,
      );
    }

    this.providers.set(key, provider);
  }

  resolve(
    request: TaxDeterminationRequest,
  ): TaxDeterminationProvider {
    const key = registryKey(
      request.jurisdictionCode,
      request.taxRegimeCode,
    );
    const provider =
      this.providers.get(key);

    if (!provider || !provider.supports(request)) {
      throw new Error(
        `No tax determination provider is available for ${key}.`,
      );
    }

    return provider;
  }

  list(): TaxDeterminationProvider[] {
    return [...this.providers.values()];
  }
}
