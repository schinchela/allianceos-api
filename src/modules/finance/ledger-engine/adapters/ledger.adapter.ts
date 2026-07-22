import type { CreateLedgerEntryInput, LedgerEntry } from "../entities/ledger.types";

export interface LedgerAdapterContext {
  countryCode?: string;
  industryCode?: string;
  customerCode?: string;
}

export interface LedgerAdapter {
  beforeCreateEntries?(
    entries: CreateLedgerEntryInput[],
    context: LedgerAdapterContext,
  ): Promise<CreateLedgerEntryInput[]>;

  afterCreateEntries?(
    entries: LedgerEntry[],
    context: LedgerAdapterContext,
  ): Promise<void>;

  beforeReverseEntries?(
    entries: LedgerEntry[],
    context: LedgerAdapterContext,
  ): Promise<LedgerEntry[]>;

  afterReverseEntries?(
    reversalEntries: LedgerEntry[],
    context: LedgerAdapterContext,
  ): Promise<void>;
}

export const defaultLedgerAdapter: LedgerAdapter = {
  async beforeCreateEntries(entries) {
    return entries;
  },

  async afterCreateEntries() {},

  async beforeReverseEntries(entries) {
    return entries;
  },

  async afterReverseEntries() {},
};