import type { ParsedBankStatement } from "../../../entities";
import type {
  BankStatementValidationIssue,
  BankStatementValidator,
} from "../../entities";

export class BankStatementBalanceValidator implements BankStatementValidator {
  readonly code = "BANK_STATEMENT_BALANCE";
  readonly label = "Bank Statement Balance";

  async validate(
    statement: ParsedBankStatement,
  ): Promise<BankStatementValidationIssue[]> {
    const issues: BankStatementValidationIssue[] = [];

    if (
      statement.openingBalance !== null &&
      statement.closingBalance !== null &&
      statement.lines.length > 0
    ) {
      const computedClosing = statement.lines.reduce(
        (balance, line) =>
          line.direction === "INFLOW"
            ? balance + Number(line.amount || 0)
            : balance - Number(line.amount || 0),
        Number(statement.openingBalance || 0),
      );

      if (Math.abs(computedClosing - Number(statement.closingBalance)) > 0.01) {
        issues.push({
          code: "CLOSING_BALANCE_MISMATCH",
          severity: "WARNING",
          field: "closingBalance",
          lineNumber: null,
          message: "Statement closing balance does not match opening balance plus transactions.",
          recommendation:
            "Review missing lines, duplicate lines, debit/credit direction, or bank-specific balance format.",
          metadata: {
            expectedClosingBalance: computedClosing,
            actualClosingBalance: statement.closingBalance,
          },
        });
      }
    }

    for (let index = 1; index < statement.lines.length; index += 1) {
      const previous = statement.lines[index - 1];
      const current = statement.lines[index];

      if (
        previous.runningBalance === null ||
        current.runningBalance === null
      ) {
        continue;
      }

      const expected =
        current.direction === "INFLOW"
          ? Number(previous.runningBalance) + Number(current.amount || 0)
          : Number(previous.runningBalance) - Number(current.amount || 0);

      if (Math.abs(expected - Number(current.runningBalance)) > 0.01) {
        issues.push({
          code: "RUNNING_BALANCE_MISMATCH",
          severity: "WARNING",
          field: "runningBalance",
          lineNumber: index + 1,
          message: "Running balance does not match the previous balance plus this transaction.",
          metadata: {
            expectedRunningBalance: expected,
            actualRunningBalance: current.runningBalance,
          },
        });
      }
    }

    return issues;
  }
}