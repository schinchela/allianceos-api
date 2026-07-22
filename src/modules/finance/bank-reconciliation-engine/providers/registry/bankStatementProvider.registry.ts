import type {
  BankStatementDocumentProvider,
  BankStatementProviderManifest,
  BankStatementProviderProfile,
  BankStatementProviderSelectionInput,
  RegisteredBankStatementProvider,
} from "../entities";

export class BankStatementProviderRegistry {
  private readonly providers = new Map<string, RegisteredBankStatementProvider>();
  private readonly profiles = new Map<string, BankStatementProviderProfile>();

  registerProfile(profile: BankStatementProviderProfile): void {
    if (this.profiles.has(profile.bankCode)) {
      throw new Error(
        `Bank statement provider profile already registered: ${profile.bankCode}`,
      );
    }

    this.profiles.set(profile.bankCode, profile);
  }

  registerProvider(params: {
    manifest: BankStatementProviderManifest;
    provider: BankStatementDocumentProvider;
  }): void {
    if (this.providers.has(params.manifest.providerCode)) {
      throw new Error(
        `Bank statement provider already registered: ${params.manifest.providerCode}`,
      );
    }

    this.providers.set(params.manifest.providerCode, {
      manifest: params.manifest,
      provider: params.provider,
    });
  }

  listProfiles(): BankStatementProviderProfile[] {
    return Array.from(this.profiles.values());
  }

  listProviders(): RegisteredBankStatementProvider[] {
    return Array.from(this.providers.values());
  }

  getProfile(bankCode: string): BankStatementProviderProfile | null {
    return this.profiles.get(bankCode) ?? null;
  }

  getProvider(providerCode: string): RegisteredBankStatementProvider | null {
    return this.providers.get(providerCode) ?? null;
  }

  selectProvider(
    input: BankStatementProviderSelectionInput,
  ): RegisteredBankStatementProvider | null {
    const candidates = this.listProviders()
      .filter((candidate) => this.matchesSelection(candidate.manifest, input))
      .sort((a, b) => this.compareManifestPriority(a.manifest, b.manifest));

    return candidates[0] ?? null;
  }

  clear(): void {
    this.providers.clear();
    this.profiles.clear();
  }

  private matchesSelection(
    manifest: BankStatementProviderManifest,
    input: BankStatementProviderSelectionInput,
  ): boolean {
    if (manifest.countryCode !== input.countryCode) {
      return false;
    }

    if (input.bankCode && manifest.bankCode !== input.bankCode) {
      return false;
    }

    if (manifest.format !== input.format) {
      return false;
    }

    if (input.requiresOCR && !manifest.capabilities.includes("OCR")) {
      return false;
    }

    if (input.isEncrypted && !manifest.encryptedDocumentSupported) {
      return false;
    }

    if (
      input.isPasswordProtected &&
      !manifest.passwordProtectedSupported
    ) {
      return false;
    }

    if (input.statementDate) {
      if (
        manifest.effectiveFrom &&
        input.statementDate < manifest.effectiveFrom
      ) {
        return false;
      }

      if (manifest.effectiveTo && input.statementDate > manifest.effectiveTo) {
        return false;
      }
    }

    return true;
  }

  private compareManifestPriority(
    left: BankStatementProviderManifest,
    right: BankStatementProviderManifest,
  ): number {
    const leftEffective = left.effectiveFrom ?? "";
    const rightEffective = right.effectiveFrom ?? "";

    if (leftEffective !== rightEffective) {
      return rightEffective.localeCompare(leftEffective);
    }

    return right.version.localeCompare(left.version);
  }
}

export function createBankStatementProviderRegistry(params: {
  profiles?: BankStatementProviderProfile[];
  providers?: RegisteredBankStatementProvider[];
}): BankStatementProviderRegistry {
  const registry = new BankStatementProviderRegistry();

  for (const profile of params.profiles ?? []) {
    registry.registerProfile(profile);
  }

  for (const provider of params.providers ?? []) {
    registry.registerProvider(provider);
  }

  return registry;
}