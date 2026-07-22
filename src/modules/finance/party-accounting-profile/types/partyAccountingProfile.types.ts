export type PartyAccountingProfileStatus = "ACTIVE" | "INACTIVE";

export type PartySettlementPreference =
  | "AUTO"
  | "MANUAL"
  | "OLDEST_DUE"
  | "EXPLICIT_ALLOCATION";

export interface FinanceD1Database {
  prepare(query: string): D1PreparedStatement;
}

export type PartyAccountingAccountRole =
  | "receivableControlAccountId"
  | "payableControlAccountId"
  | "advanceReceivedAccountId"
  | "advancePaidAccountId"
  | "depositAccountId"
  | "retentionReceivableAccountId"
  | "retentionPayableAccountId";
