export type NumberSeriesStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export type NumberSeriesResetPolicy =
  | "NEVER"
  | "YEARLY"
  | "FINANCIAL_YEAR"
  | "MONTHLY";

export interface NumberSeriesEntity {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  seriesCode: string;
  seriesName: string;

  documentType: string;

  prefix: string | null;
  suffix: string | null;
  separator: string;

  startingNumber: number;
  currentNumber: number;
  incrementBy: number;
  paddingLength: number;

  resetPolicy: NumberSeriesResetPolicy;
  financialYearId: string | null;

  allowManualOverride: boolean;

  isDefault: boolean;
  isSystem: boolean;

  status: NumberSeriesStatus;

  sequenceNumber: number;

  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface NumberSeriesRow {
  id: string;

  tenant_id: string;
  finance_tenant_id: string;
  organization_id: string;

  series_code: string;
  series_name: string;
  document_type: string;

  prefix: string | null;
  suffix: string | null;
  separator: string;

  starting_number: number;
  current_number: number;
  increment_by: number;
  padding_length: number;

  reset_policy: NumberSeriesResetPolicy;
  financial_year_id: string | null;

  allow_manual_override: number;

  is_default: number;
  is_system: number;

  status: NumberSeriesStatus;

  sequence_number: number;

  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapNumberSeriesRow(
  row: NumberSeriesRow,
): NumberSeriesEntity {
  return {
    id: row.id,

    tenantId: row.tenant_id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,

    seriesCode: row.series_code,
    seriesName: row.series_name,

    documentType: row.document_type,

    prefix: row.prefix,
    suffix: row.suffix,
    separator: row.separator,

    startingNumber: row.starting_number,
    currentNumber: row.current_number,
    incrementBy: row.increment_by,
    paddingLength: row.padding_length,

    resetPolicy: row.reset_policy,
    financialYearId: row.financial_year_id,

    allowManualOverride: Boolean(row.allow_manual_override),

    isDefault: Boolean(row.is_default),
    isSystem: Boolean(row.is_system),

    status: row.status,

    sequenceNumber: row.sequence_number,

    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}