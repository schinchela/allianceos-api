import type { FinanceD1Database } from "../../../shared/base/BaseFinanceRepository";
import type {
  BankReconciliationContext,
  BankStatementLine,
} from "../../entities";
import { BankReconciliationRepository } from "../../repository";
import type { BankSuggestionResult } from "../entities";
import { BankSuggestionRepository } from "../repository";
import {
  BankChargesSuggestionRule,
  InterestIncomeSuggestionRule,
  ManualReviewSuggestionRule,
} from "../rules";
import { createBankSuggestionRuleRegistry } from "../registry";

type BankSuggestionRuleList = ReturnType<
  ReturnType<typeof createBankSuggestionRuleRegistry>["list"]
>;

export class BankSuggestionService {
  private readonly reconciliationRepository: BankReconciliationRepository;
  private readonly suggestionRepository: BankSuggestionRepository;

  constructor(db: FinanceD1Database) {
    this.reconciliationRepository = new BankReconciliationRepository(db);
    this.suggestionRepository = new BankSuggestionRepository(db);
  }

  async suggestForSession(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<{
    results: BankSuggestionResult[];
  }> {
    const session = await this.reconciliationRepository.findSessionById({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    if (!session) {
      throw new Error("Bank reconciliation session was not found.");
    }

    const lines = await this.reconciliationRepository.listStatementLines({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    const unmatchedLines = lines.filter((line) =>
      ["IMPORTED", "PARTIALLY_MATCHED", "EXCEPTION"].includes(line.status),
    );

    const registry = createBankSuggestionRuleRegistry([
      new BankChargesSuggestionRule(),
      new InterestIncomeSuggestionRule(),
      new ManualReviewSuggestionRule(),
    ]);

    const results: BankSuggestionResult[] = [];

    for (const line of unmatchedLines) {
      results.push(await this.suggestForLine(line, registry.list()));
    }

    await this.suggestionRepository.persistBestSuggestions({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      suggestions: results.map((result) => ({
        statementLineId: result.statementLineId,
        bestSuggestion: result.bestSuggestion,
      })),
      now: new Date().toISOString(),
    });

    return { results };
  }

  async listSuggestions(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }) {
    return this.suggestionRepository.listSuggestions(params);
  }

  async approveSuggestion(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestionId: string;
    approvalNotes?: string | null;
  }) {
    const suggestion = await this.suggestionRepository.findSuggestionById({
      context: params.context,
      organizationId: params.organizationId,
      suggestionId: params.suggestionId,
    });

    if (!suggestion) {
      throw new Error("Bank voucher suggestion was not found.");
    }

    if (!["READY", "APPROVAL_REQUIRED"].includes(suggestion.status)) {
      throw new Error("Only ready or approval-required suggestions can be approved.");
    }

    return this.suggestionRepository.approveSuggestion({
      context: params.context,
      organizationId: params.organizationId,
      suggestion,
      approvalNotes: params.approvalNotes ?? null,
      now: new Date().toISOString(),
    });
  }

  async rejectSuggestion(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestionId: string;
    rejectionReason: string;
  }) {
    if (!params.rejectionReason?.trim()) {
      throw new Error("rejectionReason is required.");
    }

    const suggestion = await this.suggestionRepository.findSuggestionById({
      context: params.context,
      organizationId: params.organizationId,
      suggestionId: params.suggestionId,
    });

    if (!suggestion) {
      throw new Error("Bank voucher suggestion was not found.");
    }

    if (
      ["REJECTED", "EXECUTED", "FAILED"].includes(suggestion.status)
    ) {
      throw new Error("This suggestion cannot be rejected in its current status.");
    }

    return this.suggestionRepository.rejectSuggestion({
      context: params.context,
      organizationId: params.organizationId,
      suggestion,
      rejectionReason: params.rejectionReason.trim(),
      now: new Date().toISOString(),
    });
  }

  private async suggestForLine(
    line: BankStatementLine,
    rules: BankSuggestionRuleList,
  ): Promise<BankSuggestionResult> {
    const suggestions = [];

    for (const rule of rules) {
      const suggestion = await rule.suggest({ line });

      if (suggestion?.suggested) {
        suggestions.push(suggestion);
      }
    }

    suggestions.sort((a, b) => b.confidence - a.confidence);

    return {
      statementLineId: line.id,
      suggested: suggestions.length > 0,
      bestSuggestion: suggestions[0] ?? null,
      suggestions,
    };
  }
}