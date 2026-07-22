
import type {
  FinanceDocumentProvider,
  FinanceImportedDocument,
} from "../entities";

export class FinanceDocumentProviderRegistry<TDocument> {
  private readonly providers = new Map<string, FinanceDocumentProvider<TDocument>>();

  register(provider: FinanceDocumentProvider<TDocument>): void {
    if (this.providers.has(provider.providerCode)) {
      throw new Error(
        `Finance document provider already registered: ${provider.providerCode}`,
      );
    }

    this.providers.set(provider.providerCode, provider);
  }

  list(): FinanceDocumentProvider<TDocument>[] {
    return Array.from(this.providers.values());
  }

  get(providerCode: string): FinanceDocumentProvider<TDocument> | null {
    return this.providers.get(providerCode) ?? null;
  }

  async findCapableProvider(
    document: FinanceImportedDocument,
  ): Promise<FinanceDocumentProvider<TDocument> | null> {
    if (document.providerHint) {
      const hintedProvider = this.get(document.providerHint);

      if (hintedProvider && (await hintedProvider.canParse(document))) {
        return hintedProvider;
      }
    }

    for (const provider of this.providers.values()) {
      if (await provider.canParse(document)) {
        return provider;
      }
    }

    return null;
  }

  clear(): void {
    this.providers.clear();
  }
}

export function createFinanceDocumentProviderRegistry<TDocument>(
  providers: FinanceDocumentProvider<TDocument>[],
): FinanceDocumentProviderRegistry<TDocument> {
  const registry = new FinanceDocumentProviderRegistry<TDocument>();

  for (const provider of providers) {
    registry.register(provider);
  }

  return registry;
}