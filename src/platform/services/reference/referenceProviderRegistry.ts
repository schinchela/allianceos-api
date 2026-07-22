import type {
  ReferenceLookupManifest,
  ReferenceProvider,
} from "../../sdk/platform-sdk/reference";

export class ReferenceProviderRegistry {
  private readonly providers = new Map<string, ReferenceProvider>();

  register(provider: ReferenceProvider): void {
    const key = provider.manifest.key;

    if (this.providers.has(key)) {
      throw new Error(
        `Reference Provider '${key}' is already registered.`,
      );
    }

    this.providers.set(key, provider);
  }

  unregister(key: string): void {
    this.providers.delete(key);
  }

  has(key: string): boolean {
    return this.providers.has(key);
  }

  get(key: string): ReferenceProvider {
    const provider = this.providers.get(key);

    if (!provider) {
      throw new Error(
        `Reference Provider '${key}' is not registered.`,
      );
    }

    return provider;
  }

  list(): ReferenceLookupManifest[] {
    return [...this.providers.values()]
      .map((provider) => provider.manifest)
      .sort((a, b) => a.label.localeCompare(b.label));
  }

  clear(): void {
    this.providers.clear();
  }
}

export const referenceProviderRegistry =
  new ReferenceProviderRegistry();