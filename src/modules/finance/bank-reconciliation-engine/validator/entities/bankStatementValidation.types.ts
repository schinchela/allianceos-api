import type { ParsedBankStatement } from "../../entities";

export type BankStatementValidationSeverity =
  | "INFO"
  | "WARNING"
  | "ERROR";

export interface BankStatementValidationIssue {
  code: string;
  severity: BankStatementValidationSeverity;
  field: string | null;
  lineNumber: number | null;
  message: string;
  recommendation?: string | null;
  metadata?: Record<string, unknown>;
}

export interface BankStatementValidationReport {
  valid: boolean;
  score: number;
  errors: BankStatementValidationIssue[];
  warnings: BankStatementValidationIssue[];
  infos: BankStatementValidationIssue[];
}

export interface BankStatementValidator {
  readonly code: string;
  readonly label: string;

  validate(statement: ParsedBankStatement): Promise<BankStatementValidationIssue[]>;
}

export interface BankStatementValidationContext {
  statement: ParsedBankStatement;
}