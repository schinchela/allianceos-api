import type {
  PaymentMethodDirection,
  PaymentMethodFamily,
  PaymentMethodStatus,
  PaymentMethodTransactionType,
} from "../types/paymentMethods.types";

export interface PaymentMethodEntity {
  id: string;
  financeTenantId: string;
  organizationId: string;
  code: string;
  name: string;
  description: string | null;
  methodFamily: PaymentMethodFamily;
  direction: PaymentMethodDirection;
  defaultSettlementAccountId: string | null;
  requiresInstrumentNumber: boolean;
  requiresInstrumentDate: boolean;
  requiresMaturityDate: boolean;
  requiresBankReference: boolean;
  requiresTransactionReference: boolean;
  clearingRequired: boolean;
  reconciliationRequired: boolean;
  cashEquivalent: boolean;
  supportedTransactionTypes: PaymentMethodTransactionType[];
  metadata: Record<string, unknown> | null;
  status: PaymentMethodStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface PaymentMethodRow {
  id: string;
  finance_tenant_id: string;
  organization_id: string;
  code: string;
  name: string;
  description: string | null;
  method_family: PaymentMethodFamily;
  direction: PaymentMethodDirection;
  default_settlement_account_id: string | null;
  requires_instrument_number: number;
  requires_instrument_date: number;
  requires_maturity_date: number;
  requires_bank_reference: number;
  requires_transaction_reference: number;
  clearing_required: number;
  reconciliation_required: number;
  cash_equivalent: number;
  supported_transaction_types_json: string | null;
  metadata_json: string | null;
  status: PaymentMethodStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

function parseObject(
  value: string | null,
): Record<string, unknown> | null {
  if (!value) return null;

  try {
    const parsed: unknown = JSON.parse(value);

    return typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function parseTransactionTypes(
  value: string | null,
): PaymentMethodTransactionType[] {
  if (!value) return [];

  try {
    const parsed: unknown = JSON.parse(value);

    return Array.isArray(parsed)
      ? (parsed.filter(
          (item): item is PaymentMethodTransactionType =>
            typeof item === "string",
        ) as PaymentMethodTransactionType[])
      : [];
  } catch {
    return [];
  }
}

export function mapPaymentMethodRow(
  row: PaymentMethodRow,
): PaymentMethodEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationId: row.organization_id,
    code: row.code,
    name: row.name,
    description: row.description,
    methodFamily: row.method_family,
    direction: row.direction,
    defaultSettlementAccountId:
      row.default_settlement_account_id,
    requiresInstrumentNumber:
      row.requires_instrument_number === 1,
    requiresInstrumentDate:
      row.requires_instrument_date === 1,
    requiresMaturityDate:
      row.requires_maturity_date === 1,
    requiresBankReference:
      row.requires_bank_reference === 1,
    requiresTransactionReference:
      row.requires_transaction_reference === 1,
    clearingRequired:
      row.clearing_required === 1,
    reconciliationRequired:
      row.reconciliation_required === 1,
    cashEquivalent:
      row.cash_equivalent === 1,
    supportedTransactionTypes:
      parseTransactionTypes(
        row.supported_transaction_types_json,
      ),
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
