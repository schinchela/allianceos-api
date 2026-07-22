import type {
  BankSuggestionRule,
  BankSuggestionRuleResult,
} from "../../entities";
import type { BankStatementLine } from "../../../entities";

export class InterestIncomeSuggestionRule implements BankSuggestionRule {
  readonly code = "INTEREST_INCOME_SUGGESTION_RULE";
  readonly label = "Interest Income Suggestion Rule";

  async suggest(params: {
    line: BankStatementLine;
  }): Promise<BankSuggestionRuleResult | null> {
    if (params.line.direction !== "INFLOW") {
      return null;
    }

    const text = this.normalize(params.line.description);

    const matched =
      text.includes("interest") ||
      text.includes("int paid") ||
      text.includes("credit interest") ||
      text.includes("savings interest");

    if (!matched) {
      return null;
    }

    return {
      suggested: true,
      suggestionType: "INTEREST_INCOME",
      confidence: 98,
      reason: "Bank statement narration appears to be interest income.",
      approvalRequired: false,
      financeExecutionPlan: {
        executionType: "VOUCHER",
        engine: "JOURNAL",
        action: "CREATE",
        autoApprove: true,
        autoPost: true,
        autoReconcile: true,
        confidence: 98,
        ruleCode: this.code,
        reason: "Bank statement narration appears to be interest income.",
        payload: {
          source: "BANK_RECONCILIATION",
          statementLineId: params.line.id,
          transactionDate: params.line.transactionDate,
          narration: params.line.description,
          amount: params.line.amount,
          debitAccountId: params.line.bankAccountId,
          creditAccountHint: "INTEREST_INCOME",
        },
      },
    };
  }

  private normalize(value: string): string {
    return value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
}