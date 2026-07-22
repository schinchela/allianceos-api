import { BankStatementBankDetector } from "./detector";
import { indiaBankProfiles } from "./india";
import {
  BankStatementProviderRegistry,
  createBankStatementProviderRegistry,
} from "./registry";

export interface BankStatementProviderCatalog {
  registry: BankStatementProviderRegistry;
  detector: BankStatementBankDetector;
}

export function createBankStatementProviderCatalog(): BankStatementProviderCatalog {
  return {
    registry: createBankStatementProviderRegistry({
      profiles: indiaBankProfiles,
      providers: [],
    }),
    detector: new BankStatementBankDetector(),
  };
}