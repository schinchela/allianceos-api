import type { ParsedBankStatement } from "../../../entities";
import type {
  BankStatementValidationIssue,
  BankStatementValidator,
} from "../../entities";

export class BankStatementStructureValidator implements BankStatementValidator {
  readonly code = "BANK_STATEMENT_STRUCTURE";
  readonly label = "Bank Statement Structure";

  async validate(
    statement: ParsedBankStatement,
  ): Promise<BankStatementValidationIssue[]> {
    const issues: BankStatementValidationIssue[] = [];

    if (!statement.providerCode) {
      issues.push({
        code: "MISSING_PROVIDER_CODE",
        severity: "ERROR",
        field: "providerCode",
        lineNumber: null,
        message: "Provider code is required.",
      });
    }

    if (!statement.providerVersion) {
      issues.push({
        code: "MISSING_PROVIDER_VERSION",
        severity: "ERROR",
        field: "providerVersion",
        lineNumber: null,
        message: "Provider version is required.",
      });
    }

    if (!statement.account) {
      issues.push({
        code: "MISSING_ACCOUNT",
        severity: "ERROR",
        field: "account",
        lineNumber: null,
        message: "Bank statement account section is required.",
      });
    }

    if (!Array.isArray(statement.lines)) {
      issues.push({
        code: "INVALID_LINES",
        severity: "ERROR",
        field: "lines",
        lineNumber: null,
        message: "Statement lines must be an array.",
      });
    }

    if (Array.isArray(statement.lines) && statement.lines.length === 0) {
      issues.push({
        code: "EMPTY_STATEMENT",
        severity: "WARNING",
        field: "lines",
        lineNumber: null,
        message: "Bank statement contains no transaction lines.",
      });
    }

    return issues;
  }
}