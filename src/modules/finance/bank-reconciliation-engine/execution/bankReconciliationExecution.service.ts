import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import {
  FinanceExecutionDispatcher,
  type FinanceExecutionPlan,
  JournalExecutionExecutor,
} from "../../shared/finance-execution";
import type { BankReconciliationContext } from "../entities";
import { BankReconciliationRepository } from "../repository";
import { BankSuggestionRepository } from "../suggestion-engine";

export class BankReconciliationExecutionService {
  private readonly reconciliationRepository: BankReconciliationRepository;
  private readonly suggestionRepository: BankSuggestionRepository;

  constructor(private readonly db: FinanceD1Database) {
    this.reconciliationRepository = new BankReconciliationRepository(db);
    this.suggestionRepository = new BankSuggestionRepository(db);
  }

  async executeSuggestion(params: {
    context: BankReconciliationContext;
    organizationId: string;
    suggestionId: string;
  }) {
    const suggestion = await this.suggestionRepository.findSuggestionById({
      context: params.context,
      organizationId: params.organizationId,
      suggestionId: params.suggestionId,
    });

    if (!suggestion) {
      throw new Error("Bank voucher suggestion was not found.");
    }

    if (!["READY", "APPROVED"].includes(suggestion.status)) {
      throw new Error("Only ready or approved suggestions can be executed.");
    }

    if (!suggestion.voucherPayloadJson) {
      throw new Error("Suggestion does not contain a finance execution plan.");
    }

    const session = await this.reconciliationRepository.findSessionById({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: suggestion.sessionId,
    });

    if (!session) {
      throw new Error("Bank reconciliation session was not found.");
    }

    const executionPlan = JSON.parse(
      suggestion.voucherPayloadJson,
    ) as FinanceExecutionPlan;

    const dispatcher = new FinanceExecutionDispatcher([
      new JournalExecutionExecutor(this.db),
    ]);

    const result = await dispatcher.execute({
      plan: executionPlan,
      context: {
        tenantId: params.context.tenantId,
        financeTenantId: params.context.financeTenantId,
        organizationId: params.organizationId,
        financialYearId: session.financialYearId,
        userId: params.context.userId,
      },
    });

    const updatedSuggestion =
      await this.suggestionRepository.markSuggestionExecuted({
        context: params.context,
        organizationId: params.organizationId,
        suggestion,
        success: result.success,
        createdVoucherId: result.createdVoucherId,
        createdPostingRequestId: result.createdPostingRequestId,
        message: result.message,
        now: new Date().toISOString(),
      });

    return {
      suggestion: updatedSuggestion,
      executionPlan,
      result,
    };
  }
}