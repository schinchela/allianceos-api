import type {
  FinanceDocumentProvider,
  FinanceImportedDocumentFormat,
} from "../../../shared/document-processing-kernel";
import type { ParsedBankStatement } from "../../entities";

export type BankStatementProviderCapability =
  | "PDF"
  | "CSV"
  | "XLSX"
  | "API"
  | "ENCRYPTED_PDF"
  | "PASSWORD_PROTECTED"
  | "SCANNED_PDF"
  | "OCR"
  | "MULTILINGUAL";

export interface BankStatementProviderManifest {
  providerCode: string;
  providerName: string;
  countryCode: string;
  bankCode: string;
  documentType: "BANK_STATEMENT";
  format: FinanceImportedDocumentFormat;
  version: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  requiresOCR: boolean;
  encryptedDocumentSupported: boolean;
  passwordProtectedSupported: boolean;
  supportedLanguages: string[];
  supportedCurrencies: string[];
  capabilities: BankStatementProviderCapability[];
  metadata?: Record<string, unknown>;
}

export interface BankStatementProviderProfile {
  bankCode: string;
  displayName: string;
  countryCode: string;
  supportedFormats: FinanceImportedDocumentFormat[];
  currentPdfVersion: string | null;
  currentCsvVersion: string | null;
  currentXlsxVersion: string | null;
  currentApiVersion: string | null;
  apiAvailable: boolean;
  defaultCurrencyCode: string | null;
  defaultLanguage: string | null;
  knownNarrationPrefixes: string[];
  metadata?: Record<string, unknown>;
}

export interface BankStatementProviderSelectionInput {
  countryCode: string;
  bankCode?: string | null;
  format: FinanceImportedDocumentFormat;
  statementDate?: string | null;
  requiresOCR?: boolean;
  isEncrypted?: boolean;
  isPasswordProtected?: boolean;
}

export type BankStatementDocumentProvider =
  FinanceDocumentProvider<ParsedBankStatement>;

export interface RegisteredBankStatementProvider {
  manifest: BankStatementProviderManifest;
  provider: BankStatementDocumentProvider;
}