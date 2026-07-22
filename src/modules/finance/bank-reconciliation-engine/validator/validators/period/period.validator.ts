import type { ParsedBankStatement } from "../../../entities";
import type {
  BankStatementValidationIssue,
  BankStatementValidator,
} from "../../entities";

export class BankStatementPeriodValidator implements BankStatementValidator {
  readonly code = "BANK_STATEMENT_PERIOD";
  readonly label = "Bank Statement Period";

  async validate(
    statement: ParsedBankStatement,
  ): Promise<BankStatementValidationIssue[]> {
    const issues: BankStatementValidationIssue[] = [];

    if (
      statement.statementFromDate &&
      statement.statementToDate &&
      statement.statementFromDate > statement.statementToDate
    ) {
      issues.push({
        code: "INVALID_STATEMENT_PERIOD",
        severity: "ERROR",
        field: "statementFromDate",
        lineNumber: null,
        message: "Statement from date cannot be after statement to date.",
      });
    }

    for (const [index, line] of statement.lines.entries()) {
      if (!line.transactionDate) {
        continue;
      }

      if (
        statement.statementFromDate &&
        line.transactionDate < statement.statementFromDate
      ) {
        issues.push({
          code: "LINE_BEFORE_STATEMENT_PERIOD",
          severity: "WARNING",
          field: "transactionDate",
          lineNumber: index + 1,
          message: "Transaction date is before the statement period.",
        });
      }

      if (
        statement.statementToDate &&
        line.transactionDate > statement.statementToDate
      ) {
        issues.push({
          code: "LINE_AFTER_STATEMENT_PERIOD",
          severity: "WARNING",
          field: "transactionDate",
          lineNumber: index + 1,
          message: "Transaction date is after the statement period.",
        });
      }
    }

    return issues;
  }
}