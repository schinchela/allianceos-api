import type { ReasonCodeCategory, ReasonCodeStatus, ReasonCodeTransactionType } from "../types/reasonCodes.types";

export interface ReasonCodeEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  category: ReasonCodeCategory;
  allowedTransactionTypes: ReasonCodeTransactionType[];
  remarksRequired: boolean;
  approvalRequired: boolean;
  supportingDocumentRequired: boolean;
  accountingImpact: boolean;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  metadata: Record<string, unknown> | null;
  status: ReasonCodeStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface ReasonCodeRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  code: string;
  name: string;
  description: string | null;
  category: ReasonCodeCategory;
  allowed_transaction_types_json: string | null;
  remarks_required: number;
  approval_required: number;
  supporting_document_required: number;
  accounting_impact: number;
  effective_from: string | null;
  effective_to: string | null;
  metadata_json: string | null;
  status: ReasonCodeStatus;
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
  } catch { return null; }
}

function parseTypes(value: string | null): ReasonCodeTransactionType[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is ReasonCodeTransactionType => typeof item === "string")
      : [];
  } catch { return []; }
}

export function mapReasonCodeRow(row: ReasonCodeRow): ReasonCodeEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    code: row.code,
    name: row.name,
    description: row.description,
    category: row.category,
    allowedTransactionTypes: parseTypes(row.allowed_transaction_types_json),
    remarksRequired: row.remarks_required === 1,
    approvalRequired: row.approval_required === 1,
    supportingDocumentRequired: row.supporting_document_required === 1,
    accountingImpact: row.accounting_impact === 1,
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
