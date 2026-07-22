import type { FinanceD1Database } from "../../shared/base/BaseFinanceRepository";
import type { BankReconciliationContext } from "../entities";
import { BankReconciliationRepository } from "../repository";

export class BankReconciliationWorkflowService {
  private readonly repository: BankReconciliationRepository;

  constructor(db: FinanceD1Database) {
    this.repository = new BankReconciliationRepository(db);
  }

  async reconcileLine(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
    statementLineId: string;
  }) {
    await this.repository.reconcileStatementLine({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      statementLineId: params.statementLineId,
      now: new Date().toISOString(),
    });

    return {
      success: true,
    };
  }

  async reconcileSession(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }) {
    return this.repository.reconcileEligibleSessionLines({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      now: new Date().toISOString(),
    });
  }
}