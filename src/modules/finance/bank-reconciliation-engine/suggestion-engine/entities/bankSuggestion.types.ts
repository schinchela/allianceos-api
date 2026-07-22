import type {
  BankStatementLine,
  BankVoucherSuggestionType,
} from "../../entities";
import type { FinanceExecutionPlan } from "../../../shared/finance-execution";

export interface BankSuggestionRuleResult {
  suggested: boolean;
  suggestionType: BankVoucherSuggestionType;
  confidence: number;
  reason: string;
  approvalRequired: boolean;
  financeExecutionPlan: FinanceExecutionPlan | null;
}

export interface BankSuggestionRule {
  readonly code: string;
  readonly label: string;

  suggest(params: {
    line: BankStatementLine;
  }): Promise<BankSuggestionRuleResult | null>;
}

export interface BankSuggestionResult {
  statementLineId: string;
  suggested: boolean;
  bestSuggestion: BankSuggestionRuleResult | null;
  suggestions: BankSuggestionRuleResult[];
}