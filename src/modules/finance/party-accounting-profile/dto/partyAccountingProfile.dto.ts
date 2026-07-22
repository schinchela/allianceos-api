import type {
  PartyAccountingProfileStatus,
  PartySettlementPreference,
} from "../types/partyAccountingProfile.types";

export interface CreatePartyAccountingProfileDto {
  partyId: string;
  receivableControlAccountId?: string | null;
  payableControlAccountId?: string | null;
  advanceReceivedAccountId?: string | null;
  advancePaidAccountId?: string | null;
  depositAccountId?: string | null;
  retentionReceivableAccountId?: string | null;
  retentionPayableAccountId?: string | null;
  defaultCurrency?: string;
  paymentTermsCode?: string | null;
  creditLimit?: number;
  creditDays?: number;
  settlementPreference?: PartySettlementPreference;
  withholdingApplicable?: boolean;
  taxApplicable?: boolean;
  complianceMetadata?: Record<string, unknown> | null;
}

export interface UpdatePartyAccountingProfileDto {
  receivableControlAccountId?: string | null;
  payableControlAccountId?: string | null;
  advanceReceivedAccountId?: string | null;
  advancePaidAccountId?: string | null;
  depositAccountId?: string | null;
  retentionReceivableAccountId?: string | null;
  retentionPayableAccountId?: string | null;
  defaultCurrency?: string;
  paymentTermsCode?: string | null;
  creditLimit?: number;
  creditDays?: number;
  settlementPreference?: PartySettlementPreference;
  withholdingApplicable?: boolean;
  taxApplicable?: boolean;
  complianceMetadata?: Record<string, unknown> | null;
  status?: PartyAccountingProfileStatus;
  expectedVersion: number;
}
