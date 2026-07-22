import type { ParsedBankStatement } from "../../../entities";
import type {
  BankStatementValidationIssue,
  BankStatementValidator,
} from "../../entities";

export class BankStatementTransactionValidator implements BankStatementValidator {
  readonly code = "BANK_STATEMENT_TRANSACTIONS";
  readonly label = "Bank Statement Transactions";

  async validate(
    statement: ParsedBankStatement,
  ): Promise<BankStatementValidationIssue[]> {
    const issues: BankStatementValidationIssue[] = [];

    for (const [index, line] of statement.lines.entries()) {
      const lineNumber = index + 1;

      if (!line.transactionDate) {
        issues.push({
          code: "MISSING_TRANSACTION_DATE",
          severity: "ERROR",
          field: "transactionDate",
          lineNumber,
          message: "Transaction date is required.",
        });
      }

      if (!line.description?.trim()) {
        issues.push({
          code: "MISSING_DESCRIPTION",
          severity: "ERROR",
          field: "description",
          lineNumber,
          message: "Transaction description is required.",
        });
      }

      if (line.direction !== "INFLOW" && line.direction !== "OUTFLOW") {
        issues.push({
          code: "INVALID_DIRECTION",
          severity: "ERROR",
          field: "direction",
          lineNumber,
          message: "Transaction direction must be INFLOW or OUTFLOW.",
        });
      }

      if (!Number.isFinite(Number(line.amount)) || Number(line.amount) <= 0) {
        issues.push({
          code: "INVALID_AMOUNT",
          severity: "ERROR",
          field: "amount",
          lineNumber,
          message: "Transaction amount must be greater than zero.",
        });
      }

      if (!line.referenceNumber && !line.chequeNumber) {
        issues.push({
          code: "MISSING_REFERENCE",
          severity: "INFO",
          field: "referenceNumber",
          lineNumber,
          message: "Transaction has no reference number or cheque number.",
        });
      }
    }

    return issues;
  }
}