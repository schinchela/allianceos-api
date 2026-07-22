import type { FinanceImportedDocumentFormat } from "../../../shared/document-processing-kernel";
import { createBankStatementProviderCatalog } from "../bankStatementProvider.catalog";
import type {
  BankDetectionInput,
  BankDetectionResult,
} from "../detector";
import type {
  BankStatementProviderProfile,
  BankStatementProviderSelectionInput,
  RegisteredBankStatementProvider,
} from "../entities";

export class BankStatementProviderService {
  private readonly catalog = createBankStatementProviderCatalog();

  listProfiles(): BankStatementProviderProfile[] {
    return this.catalog.registry.listProfiles();
  }

  getProfile(bankCode: string): BankStatementProviderProfile | null {
    return this.catalog.registry.getProfile(bankCode);
  }

  detectBank(input: BankDetectionInput): BankDetectionResult {
    return this.catalog.detector.detect(input);
  }

  selectProvider(
    input: BankStatementProviderSelectionInput,
  ): RegisteredBankStatementProvider | null {
    return this.catalog.registry.selectProvider(input);
  }

  listFormatsForBank(bankCode: string): FinanceImportedDocumentFormat[] {
    const profile = this.getProfile(bankCode);

    return profile?.supportedFormats ?? [];
  }
}