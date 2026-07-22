import type {
  SettlementToleranceDirection,
  SettlementTolerancePartyApplicability,
  SettlementToleranceStatus,
  SettlementToleranceThresholdBasis,
  SettlementToleranceTransactionType,
} from "../types/settlementToleranceRules.types";

export interface CreateSettlementToleranceRuleDto {
  code: string;
  name: string;
  description: string | null;
  direction: SettlementToleranceDirection;
  thresholdBasis: SettlementToleranceThresholdBasis;
  amountTolerance: number | null;
  percentageTolerance: number | null;
  partyApplicability: SettlementTolerancePartyApplicability;
  allowedTransactionTypes: SettlementToleranceTransactionType[];
  currencyId: string | null;
  autoWriteOffAllowed: boolean;
  writeOffAccountId: string | null;
  approvalRequired: boolean;
  approvalThresholdAmount: number | null;
  minimumDocumentAmount: number | null;
  maximumDocumentAmount: number | null;
  priority: number;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  metadata: Record<string, unknown> | null;
}

export interface UpdateSettlementToleranceRuleDto
  extends Partial<CreateSettlementToleranceRuleDto> {
  expectedVersion: number;
  status?: SettlementToleranceStatus;
}
