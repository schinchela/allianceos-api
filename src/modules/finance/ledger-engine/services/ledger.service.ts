import { BaseFinanceService } from "../../shared/base/BaseFinanceService";

import { FinanceConflictError } from "../../shared/exceptions/FinanceConflictError";

import { LedgerEngineRules } from "../business-rules/ledger.engine.rules";

import type {
  CreateLedgerEntryInput,
  LedgerAccountBalance,
  LedgerEntry,
  LedgerQueryParams,
} from "../entities/ledger.types";

import {
  LedgerRepository,
  type CreateLedgerEntryRecord,
  type CreateLedgerEventRecord,
} from "../repositories/ledger.repository";

export class LedgerService extends BaseFinanceService {
  constructor(
    private readonly repository: LedgerRepository,
  ) {
    super();
  }

  private async nextRunningBalance(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
    debit: number,
    credit: number,
  ): Promise<number> {
    const previous =
      await this.repository.getLastRunningBalance(
        tenantId,
        financeTenantId,
        organizationId,
        accountId,
      );

    return LedgerEngineRules.calculateRunningBalance(
      previous,
      debit,
      credit,
    );
  }

  private async createLedgerRecord(
    input: CreateLedgerEntryInput,
    options?: {
      reversedEntryId?: string | null;
      isReversal?: boolean;
    },
  ): Promise<CreateLedgerEntryRecord> {
    const now = this.now();

    return {
      id: this.createId("fle"),
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      postingRequestId: input.postingRequestId,
      accountId: input.accountId,
      partyId: input.partyId,
      financialYearId: input.financialYearId,
      accountingPeriodId: input.accountingPeriodId,
      transactionDate: input.transactionDate,
      referenceNumber: input.referenceNumber,
      narration: input.narration,
      debit: input.debit,
      credit: input.credit,
      runningBalance:
        await this.nextRunningBalance(
          input.tenantId,
          input.financeTenantId,
          input.organizationId,
          input.accountId,
          input.debit,
          input.credit,
        ),
      reversedEntryId:
        options?.reversedEntryId ?? null,
      isReversal:
        options?.isReversal ?? false,
      createdBy: input.createdBy,
      now,
    };
  }

  private createLedgerEvent(
    ledgerEntryId: string,
    eventName: string,
    payload: string | null,
    userId: string | null,
  ): CreateLedgerEventRecord {
    return {
      id: this.createId("fevt"),
      ledgerEntryId,
      eventName,
      eventPayload: payload,
      occurredAt: this.now(),
      occurredBy: userId,
    };
  }

  async createEntries(
    entries: CreateLedgerEntryInput[],
    options?: {
      reversalLinks?: Record<number, string>;
    },
  ): Promise<LedgerEntry[]> {
    const validation =
      LedgerEngineRules.validate(entries);

    if (!validation.valid) {
      throw new FinanceConflictError(
        "Ledger entries are not valid.",
        {
          errors: validation.errors,
          warnings: validation.warnings,
        },
      );
    }

    const records: CreateLedgerEntryRecord[] = [];

    for (const [index, entry] of entries.entries()) {
      records.push(
        await this.createLedgerRecord(entry, {
          reversedEntryId:
            options?.reversalLinks?.[index] ?? null,
          isReversal:
            Boolean(options?.reversalLinks?.[index]),
        }),
      );
    }

    await this.repository.createEntries(records);

    for (const record of records) {
      await this.updateDailyBalance(record);

      await this.repository.recordEvent(
        this.createLedgerEvent(
          record.id,
          "LedgerEntryCreated",
          JSON.stringify({
            accountId: record.accountId,
            debit: record.debit,
            credit: record.credit,
            postingRequestId: record.postingRequestId,
            reversedEntryId: record.reversedEntryId,
            isReversal: record.isReversal,
          }),
          record.createdBy,
        ),
      );
    }

    return this.repository.listPostingLedger(
      entries[0].tenantId,
      entries[0].financeTenantId,
      entries[0].organizationId,
      entries[0].postingRequestId,
    );
  }

  async createFromPosting(input: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
    financialYearId: string;
    accountingPeriodId: string | null;
    postingDate: string;
    referenceNumber: string | null;
    narration: string | null;
    lines: Array<{
      accountId: string;
      partyId: string | null;
      debit: number;
      credit: number;
      lineNarration: string | null;
    }>;
    userId: string | null;
  }): Promise<LedgerEntry[]> {
    const existingEntries =
      await this.repository.listPostingLedger(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.postingRequestId,
      );

    if (existingEntries.length > 0) {
      return existingEntries;
    }

    const entries: CreateLedgerEntryInput[] =
      input.lines.map((line) => ({
        tenantId: input.tenantId,
        financeTenantId: input.financeTenantId,
        organizationId: input.organizationId,
        postingRequestId: input.postingRequestId,
        accountId: line.accountId,
        partyId: line.partyId,
        financialYearId: input.financialYearId,
        accountingPeriodId: input.accountingPeriodId,
        transactionDate: input.postingDate,
        referenceNumber: input.referenceNumber,
        narration: line.lineNarration || input.narration,
        debit: Number(line.debit || 0),
        credit: Number(line.credit || 0),
        createdBy: input.userId,
      }));

    const created =
      await this.createEntries(entries);

    if (created.length > 0) {
      await this.repository.recordEvent(
        this.createLedgerEvent(
          created[0].id,
          "LedgerEntriesCreated",
          JSON.stringify({
            postingRequestId: input.postingRequestId,
            count: created.length,
            idempotent: false,
          }),
          input.userId,
        ),
      );
    }

    return created;
  }

  async reversePosting(input: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    postingRequestId: string;
    reversalReason: string;
    userId: string | null;
  }): Promise<LedgerEntry[]> {
    const existingEntries =
      await this.repository.listPostingLedger(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.postingRequestId,
      );

    if (existingEntries.length === 0) {
      throw new FinanceConflictError(
        "No ledger entries found for this posting request.",
      );
    }

    const originalEntries =
      existingEntries.filter(
        (entry) => !entry.isReversal,
      );

    const existingReversals =
      existingEntries.filter(
        (entry) => entry.isReversal,
      );

    if (existingReversals.length > 0) {
      return existingReversals;
    }

    const reversalInputs: CreateLedgerEntryInput[] = [];
    const reversalLinks: Record<number, string> = {};

    for (const [index, entry] of originalEntries.entries()) {
      if (!LedgerEngineRules.canReverse(entry)) {
        throw new FinanceConflictError(
          "Ledger entry cannot be reversed.",
          {
            ledgerEntryId: entry.id,
            isReversal: entry.isReversal,
            reversedEntryId: entry.reversedEntryId,
          },
        );
      }

      reversalLinks[index] = entry.id;

      reversalInputs.push({
        tenantId: entry.tenantId,
        financeTenantId: entry.financeTenantId,
        organizationId: entry.organizationId,
        postingRequestId: entry.postingRequestId,
        accountId: entry.accountId,
        partyId: entry.partyId,
        financialYearId: entry.financialYearId,
        accountingPeriodId: entry.accountingPeriodId,
        transactionDate: entry.transactionDate,
        referenceNumber: entry.referenceNumber,
        narration: `REVERSAL: ${input.reversalReason}`,
        debit: entry.credit,
        credit: entry.debit,
        createdBy: input.userId,
      });
    }

    const reversalEntries =
      await this.createEntries(
        reversalInputs,
        {
          reversalLinks,
        },
      );

    for (const entry of reversalEntries) {
      await this.repository.recordEvent(
        this.createLedgerEvent(
          entry.id,
          "LedgerEntryReversed",
          JSON.stringify({
            postingRequestId: input.postingRequestId,
            reversalReason: input.reversalReason,
            reversedEntryId: entry.reversedEntryId,
          }),
          input.userId,
        ),
      );
    }

    if (reversalEntries.length > 0) {
      await this.repository.recordEvent(
        this.createLedgerEvent(
          reversalEntries[0].id,
          "LedgerPostingReversed",
          JSON.stringify({
            postingRequestId: input.postingRequestId,
            reversalReason: input.reversalReason,
            count: reversalEntries.length,
          }),
          input.userId,
        ),
      );
    }

    return reversalEntries;
  }

  private async updateDailyBalance(
    record: CreateLedgerEntryRecord,
  ): Promise<void> {
    await this.repository.upsertDailyBalance({
      id: this.createId("fle"),
      tenantId: record.tenantId,
      financeTenantId: record.financeTenantId,
      organizationId: record.organizationId,
      accountId: record.accountId,
      balanceDate: record.transactionDate,
      debit: record.debit,
      credit: record.credit,
      closingBalance: record.runningBalance,
      now: record.now,
    });

    await this.repository.recordEvent(
      this.createLedgerEvent(
        record.id,
        "LedgerDailyBalanceUpdated",
        JSON.stringify({
          accountId: record.accountId,
          balanceDate: record.transactionDate,
          debit: record.debit,
          credit: record.credit,
          closingBalance: record.runningBalance,
        }),
        record.createdBy,
      ),
    );
  }

  async getEntry(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    ledgerEntryId: string,
  ): Promise<LedgerEntry> {
    const entry =
      await this.repository.getEntryById(
        tenantId,
        financeTenantId,
        organizationId,
        ledgerEntryId,
      );

    return this.ensureFound(
      entry,
      "Ledger entry not found.",
    );
  }

  async listEntries(
    params: LedgerQueryParams,
  ): Promise<LedgerEntry[]> {
    return this.repository.listEntries(params);
  }

  async getAccountLedger(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
    fromDate?: string,
    toDate?: string,
  ): Promise<LedgerEntry[]> {
    return this.repository.listAccountLedger(
      tenantId,
      financeTenantId,
      organizationId,
      accountId,
      fromDate,
      toDate,
    );
  }

  async getPartyLedger(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    partyId: string,
    fromDate?: string,
    toDate?: string,
  ): Promise<LedgerEntry[]> {
    return this.repository.listPartyLedger(
      tenantId,
      financeTenantId,
      organizationId,
      partyId,
      fromDate,
      toDate,
    );
  }

  async getPostingLedger(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    postingRequestId: string,
  ): Promise<LedgerEntry[]> {
    return this.repository.listPostingLedger(
      tenantId,
      financeTenantId,
      organizationId,
      postingRequestId,
    );
  }

  async getAccountBalance(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<LedgerAccountBalance> {
    return this.repository.getAccountBalance(
      tenantId,
      financeTenantId,
      organizationId,
      accountId,
    );
  }

  async getTrialBalanceSource(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ): Promise<LedgerAccountBalance[]> {
    return this.repository.getTrialBalanceSource(
      tenantId,
      financeTenantId,
      organizationId,
    );
  }

  async getLedgerSummary(
    tenantId: string,
    financeTenantId: string,
    organizationId: string,
  ) {
    return this.repository.getLedgerSummary(
      tenantId,
      financeTenantId,
      organizationId,
    );
  }

  async listEvents(
    ledgerEntryId: string,
  ) {
    return this.repository.listEvents(
      ledgerEntryId,
    );
  }
}