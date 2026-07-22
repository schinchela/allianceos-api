import type {
  BankSuggestionRule,
  BankSuggestionRuleResult,
} from "../../entities";
import type { BankStatementLine } from "../../../entities";

export class ManualReviewSuggestionRule implements BankSuggestionRule {
  readonly code = "MANUAL_REVIEW_SUGGESTION_RULE";
  readonly label = "Manual Review Suggestion Rule";

  async suggest(params: {
    line: BankStatementLine;
  }): Promise<BankSuggestionRuleResult | null> {
    return {
      suggested: true,
      suggestionType: "MANUAL_REVIEW",
      confidence: 25,
      reason: "No high-confidence automatic voucher suggestion rule matched this statement line.",
      approvalRequired: true,
      financeExecutionPlan: {
        executionType: "WORKFLOW",
        engine: "APPROVAL_WORKFLOW",
        action: "APPROVE",
        autoApprove: false,
        autoPost: false,
        autoReconcile: false,
        confidence: 25,
        ruleCode: this.code,
        reason:
          "No high-confidence automatic voucher suggestion rule matched this statement line.",
        payload: {
          source: "BANK_RECONCILIATION",
          statementLineId: params.line.id,
          transactionDate: params.line.transactionDate,
          description: params.line.description,
          direction: params.line.direction,
          amount: params.line.amount,
        },
      },
    };
  }
}