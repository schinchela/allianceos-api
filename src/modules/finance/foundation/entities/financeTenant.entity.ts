import type { FinanceTenantStatus, FinanceTenantType } from "../types/financeFoundation.types";

export interface FinanceTenantEntity {
  id: string;
  tenantCode: string;
  tenantType: FinanceTenantType;
  sourceAssociationId: string | null;
  displayName: string;
  legalName: string | null;
  status: FinanceTenantStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface FinanceTenantRow {
  id: string;
  tenant_code: string;
  tenant_type: FinanceTenantType;
  source_association_id: string | null;
  display_name: string;
  legal_name: string | null;
  status: FinanceTenantStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

export function mapFinanceTenantRow(row: FinanceTenantRow): FinanceTenantEntity {
  return {
    id: row.id,
    tenantCode: row.tenant_code,
    tenantType: row.tenant_type,
    sourceAssociationId: row.source_association_id,
    displayName: row.display_name,
    legalName: row.legal_name,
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