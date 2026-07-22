import type {
  ChargeAdjustmentCalculationBasis,
  ChargeAdjustmentEffect,
  ChargeAdjustmentLevel,
  ChargeAdjustmentPostingOrientation,
  ChargeAdjustmentStatus,
  ChargeAdjustmentTaxSequence,
  ChargeAdjustmentTransactionType,
} from "../types/chargeAdjustmentTypes.types";

export interface ChargeAdjustmentTypeEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  effect: ChargeAdjustmentEffect;
  applicabilityLevel: ChargeAdjustmentLevel;
  calculationBasis: ChargeAdjustmentCalculationBasis;
  taxableValueImpact: boolean;
  taxSequence: ChargeAdjustmentTaxSequence;
  defaultPostingAccountId: string | null;
  postingOrientation: ChargeAdjustmentPostingOrientation;
  allowedTransactionTypes: ChargeAdjustmentTransactionType[];
  taxCode: string | null;
  approvalRequired: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  metadata: Record<string, unknown> | null;
  status: ChargeAdjustmentStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface ChargeAdjustmentTypeRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  code: string;
  name: string;
  description: string | null;
  effect: ChargeAdjustmentEffect;
  applicability_level: ChargeAdjustmentLevel;
  calculation_basis: ChargeAdjustmentCalculationBasis;
  taxable_value_impact: number;
  tax_sequence: ChargeAdjustmentTaxSequence;
  default_posting_account_id: string | null;
  posting_orientation: ChargeAdjustmentPostingOrientation;
  allowed_transaction_types_json: string | null;
  tax_code: string | null;
  approval_required: number;
  effective_from: string | null;
  effective_to: string | null;
  metadata_json: string | null;
  status: ChargeAdjustmentStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

function parseObject(value: string | null): Record<string, unknown> | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function parseTransactionTypes(
  value: string | null,
): ChargeAdjustmentTransactionType[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter(
          (item): item is ChargeAdjustmentTransactionType =>
            typeof item === "string",
        )
      : [];
  } catch {
    return [];
  }
}

export function mapChargeAdjustmentTypeRow(
  row: ChargeAdjustmentTypeRow,
): ChargeAdjustmentTypeEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    code: row.code,
    name: row.name,
    description: row.description,
    effect: row.effect,
    applicabilityLevel: row.applicability_level,
    calculationBasis: row.calculation_basis,
    taxableValueImpact: row.taxable_value_impact === 1,
    taxSequence: row.tax_sequence,
    defaultPostingAccountId: row.default_posting_account_id,
    postingOrientation: row.posting_orientation,
    allowedTransactionTypes: parseTransactionTypes(
      row.allowed_transaction_types_json,
    ),
    taxCode: row.tax_code,
    approvalRequired: row.approval_required === 1,
    effectiveFrom: row.effective_from,
    effectiveTo: row.effective_to,
    metadata: parseObject(row.metadata_json),
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    deletedAt: row.deleted_at,
    deletedBy: row.deleted_by,
    version: row.version,
  };
}
