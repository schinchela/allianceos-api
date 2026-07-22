import type {
  BankSuggestionRule,
  BankSuggestionRuleResult,
} from "../../entities";
import type { BankStatementLine } from "../../../entities";

export class BankChargesSuggestionRule implements BankSuggestionRule {
  readonly code = "BANK_CHARGES_SUGGESTION_RULE";
  readonly label = "Bank Charges Suggestion Rule";

  async suggest(params: {
    line: BankStatementLine;
  }): Promise<BankSuggestionRuleResult | null> {
    if (params.line.direction !== "OUTFLOW") {
      return null;
    }

    const text = this.normalize(params.line.description);

    const matched =
      text.includes("bank charge") ||
      text.includes("bank charges") ||
      text.includes("charges") ||
      text.includes("charge") ||
      text.includes("sms charge") ||
      text.includes("debit card charge") ||
      text.includes("atm charge") ||
      text.includes("imps charge") ||
      text.includes("neft charge") ||
      text.includes("rtgs charge");

    if (!matched) {
      return null;
    }

    const approvalRequired = Number(params.line.amount || 0) > 500;

    return {
      suggested: true,
      suggestionType: "BANK_CHARGES",
      confidence: 98,
      reason: "Bank statement narration appears to be bank charges.",
      approvalRequired,
      financeExecutionPlan: {
        executionType: "VOUCHER",
        engine: "JOURNAL",
        action: "CREATE",
        autoApprove: !approvalRequired,
        autoPost: !approvalRequired,
        autoReconcile: !approvalRequired,
        confidence: 98,
        ruleCode: this.code,
        reason: "Bank statement narration appears to be bank charges.",
        payload: {
          source: "BANK_RECONCILIATION",
          statementLineId: params.line.id,
          transactionDate: params.line.transactionDate,
          narration: params.line.description,
          amount: params.line.amount,
          debitAccountHint: "BANK_CHARGES_EXPENSE",
          creditAccountId: params.line.bankAccountId,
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