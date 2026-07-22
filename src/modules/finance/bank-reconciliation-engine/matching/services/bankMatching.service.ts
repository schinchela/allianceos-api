import type { FinanceD1Database } from "../../../shared/base/BaseFinanceRepository";
import type {
  BankReconciliationContext,
  BankReconciliationSession,
} from "../../entities";
import {
  BankReconciliationRepository,
  type CreateBankReconciliationMatchRecord,
} from "../../repository";
import type { BankMatchingResult } from "../entities";
import { CoreBankMatcher } from "../matchers";
import { BankVoucherFingerprintRepository } from "../repository";
import { createBankMatcherRegistry } from "../registry";

export class BankMatchingService {
  private readonly reconciliationRepository: BankReconciliationRepository;
  private readonly fingerprintRepository: BankVoucherFingerprintRepository;

  constructor(db: FinanceD1Database) {
    this.reconciliationRepository = new BankReconciliationRepository(db);
    this.fingerprintRepository = new BankVoucherFingerprintRepository(db);
  }

  async matchSession(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<{
    session: BankReconciliationSession;
    results: BankMatchingResult[];
  }> {
    const session = await this.loadSession(params);

    const lines = await this.reconciliationRepository.listStatementLines({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    const fingerprints = await this.fingerprintRepository.listFingerprints({
      tenantId: params.context.tenantId,
      financeTenantId: params.context.financeTenantId,
      organizationId: params.organizationId,
      bankAccountId: session.bankAccountId,
      fromDate: session.statementFromDate,
      toDate: session.statementToDate,
    });

    const registry = createBankMatcherRegistry([new CoreBankMatcher()]);
    const results: BankMatchingResult[] = [];
    const matchRecords: CreateBankReconciliationMatchRecord[] = [];

    for (const line of lines) {
      const candidates = [];

      for (const matcher of registry.list()) {
        candidates.push(
          ...(await matcher.match({
            statementLineId: line.id,
            statementDate: line.transactionDate,
            statementAmount: line.amount,
            statementDirection: line.direction,
            statementReferenceNumber: line.referenceNumber,
            statementChequeNumber: line.chequeNumber,
            statementDescription: line.description,
            fingerprints,
          })),
        );
      }

      const deduped = this.dedupeCandidates(candidates);
      const bestCandidate = deduped[0] ?? null;
      const matched = Boolean(bestCandidate && bestCandidate.confidence >= 60);

      results.push({
        statementLineId: line.id,
        matched,
        bestCandidate: matched ? bestCandidate : null,
        candidates: deduped,
      });

      matchRecords.push({
        statementLineId: line.id,
        ledgerEntryId: matched ? bestCandidate.ledgerEntryId : null,
        postingRequestId: matched ? bestCandidate.postingRequestId : null,
        matchStatus: matched ? "AUTO_MATCHED" : "UNMATCHED",
        matchScore: bestCandidate?.confidence ?? 0,
        matchReason: bestCandidate
          ? bestCandidate.reasons.join(" ")
          : "No matching ledger entry found.",
      });
    }

    const now = new Date().toISOString();

    await this.reconciliationRepository.persistMatchResults({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
      records: matchRecords,
      now,
    });

    const updatedSession = await this.loadSession(params);

    return {
      session: updatedSession,
      results,
    };
  }

  private async loadSession(params: {
    context: BankReconciliationContext;
    organizationId: string;
    sessionId: string;
  }): Promise<BankReconciliationSession> {
    const session = await this.reconciliationRepository.findSessionById({
      context: params.context,
      organizationId: params.organizationId,
      sessionId: params.sessionId,
    });

    if (!session) {
      throw new Error("Bank reconciliation session was not found.");
    }

    return session;
  }

  private dedupeCandidates(candidates: BankMatchingResult["candidates"]) {
    const map = new Map<string, BankMatchingResult["candidates"][number]>();

    for (const candidate of candidates) {
      const key = `${candidate.postingRequestId}:${candidate.ledgerEntryId}`;
      const existing = map.get(key);

      if (!existing || candidate.confidence > existing.confidence) {
        map.set(key, candidate);
      }
    }

    return Array.from(map.values()).sort(
      (left, right) => right.confidence - left.confidence,
    );
  }
}