import type {
  PaymentTermApplicability,
  PaymentTermDueBasis,
  PaymentTermStatus,
} from "../types/paymentTerms.types";

export interface PaymentTermEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  dueBasis: PaymentTermDueBasis;
  creditDays: number;
  graceDays: number;
  earlyDiscountPercent: number;
  earlyDiscountDays: number;
  applicability: PaymentTermApplicability;
  installmentEnabled: boolean;
  installmentMetadata: Record<string, unknown> | null;
  status: PaymentTermStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface PaymentTermRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  code: string;
  name: string;
  description: string | null;
  due_basis: PaymentTermDueBasis;
  credit_days: number;
  grace_days: number;
  early_discount_percent: number;
  early_discount_days: number;
  applicability: PaymentTermApplicability;
  installment_enabled: number;
  installment_metadata_json: string | null;
  status: PaymentTermStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

function parseMetadata(value: string | null): Record<string, unknown> | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

export function mapPaymentTermRow(row: PaymentTermRow): PaymentTermEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    code: row.code,
    name: row.name,
    description: row.description,
    dueBasis: row.due_basis,
    creditDays: row.credit_days,
    graceDays: row.grace_days,
    earlyDiscountPercent: row.early_discount_percent,
    earlyDiscountDays: row.early_discount_days,
    applicability: row.applicability,
    installmentEnabled: row.installment_enabled === 1,
    installmentMetadata: parseMetadata(row.installment_metadata_json),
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
