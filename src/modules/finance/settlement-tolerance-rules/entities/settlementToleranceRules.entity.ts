import type {
  SettlementToleranceDirection,
  SettlementTolerancePartyApplicability,
  SettlementToleranceStatus,
  SettlementToleranceThresholdBasis,
  SettlementToleranceTransactionType,
} from "../types/settlementToleranceRules.types";

export interface SettlementToleranceRuleEntity {
  id: string; financeTenantId: string; organizationId: string; code: string; name: string;
  description: string | null; direction: SettlementToleranceDirection;
  thresholdBasis: SettlementToleranceThresholdBasis; amountTolerance: number | null;
  percentageTolerance: number | null; partyApplicability: SettlementTolerancePartyApplicability;
  allowedTransactionTypes: SettlementToleranceTransactionType[]; currencyId: string | null;
  autoWriteOffAllowed: boolean; writeOffAccountId: string | null; approvalRequired: boolean;
  approvalThresholdAmount: number | null; minimumDocumentAmount: number | null;
  maximumDocumentAmount: number | null; priority: number; effectiveFrom: string | null;
  effectiveTo: string | null; metadata: Record<string, unknown> | null; status: SettlementToleranceStatus;
  createdAt: string; createdBy: string | null; updatedAt: string; updatedBy: string | null;
  deletedAt: string | null; deletedBy: string | null; version: number;
}

export interface SettlementToleranceRuleRow {
  id: string; finance_tenant_id: string; organization_id: string; code: string; name: string;
  description: string | null; direction: SettlementToleranceDirection;
  threshold_basis: SettlementToleranceThresholdBasis; amount_tolerance: number | null;
  percentage_tolerance: number | null; party_applicability: SettlementTolerancePartyApplicability;
  allowed_transaction_types_json: string | null; currency_id: string | null;
  auto_write_off_allowed: number; write_off_account_id: string | null; approval_required: number;
  approval_threshold_amount: number | null; minimum_document_amount: number | null;
  maximum_document_amount: number | null; priority: number; effective_from: string | null;
  effective_to: string | null; metadata_json: string | null; status: SettlementToleranceStatus;
  created_at: string; created_by: string | null; updated_at: string; updated_by: string | null;
  deleted_at: string | null; deleted_by: string | null; version: number;
}

function parseObject(value: string | null): Record<string, unknown> | null {
  if (!value) return null;
  try { const parsed: unknown = JSON.parse(value); return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null; } catch { return null; }
}
function parseTypes(value: string | null): SettlementToleranceTransactionType[] {
  if (!value) return [];
  try { const parsed: unknown = JSON.parse(value); return Array.isArray(parsed) ? parsed.filter((x): x is SettlementToleranceTransactionType => typeof x === "string") : []; } catch { return []; }
}
export function mapSettlementToleranceRuleRow(row: SettlementToleranceRuleRow): SettlementToleranceRuleEntity {
  return {
    id: row.id, financeTenantId: row.finance_tenant_id, organizationId: row.organization_id,
    code: row.code, name: row.name, description: row.description, direction: row.direction,
    thresholdBasis: row.threshold_basis, amountTolerance: row.amount_tolerance,
    percentageTolerance: row.percentage_tolerance, partyApplicability: row.party_applicability,
    allowedTransactionTypes: parseTypes(row.allowed_transaction_types_json), currencyId: row.currency_id,
    autoWriteOffAllowed: row.auto_write_off_allowed === 1, writeOffAccountId: row.write_off_account_id,
    approvalRequired: row.approval_required === 1, approvalThresholdAmount: row.approval_threshold_amount,
    minimumDocumentAmount: row.minimum_document_amount, maximumDocumentAmount: row.maximum_document_amount,
    priority: row.priority, effectiveFrom: row.effective_from, effectiveTo: row.effective_to,
    metadata: parseObject(row.metadata_json), status: row.status, createdAt: row.created_at,
    createdBy: row.created_by, updatedAt: row.updated_at, updatedBy: row.updated_by,
    deletedAt: row.deleted_at, deletedBy: row.deleted_by, version: row.version,
  };
}
