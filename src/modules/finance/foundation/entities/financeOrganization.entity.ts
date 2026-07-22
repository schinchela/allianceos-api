import type { FinanceRecordStatus } from "../types/financeFoundation.types";

export interface FinanceOrganizationEntity {
  id: string;
  financeTenantId: string;
  organizationCode: string;
  organizationName: string;
  legalName: string | null;
  registrationNumber: string | null;
  taxRegistrationNumber: string | null;
  countryCode: string;
  baseCurrency: string;
  currencySymbol: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  isPrimary: boolean;
  status: FinanceRecordStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  deletedAt: string | null;
  deletedBy: string | null;
  version: number;
}

export interface FinanceOrganizationRow {
  id: string;
  finance_tenant_id: string;
  organization_code: string;
  organization_name: string;
  legal_name: string | null;
  registration_number: string | null;
  tax_registration_number: string | null;
  country_code: string;
  base_currency: string;
  currency_symbol: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  is_primary: number;
  status: FinanceRecordStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
  deleted_at: string | null;
  deleted_by: string | null;
  version: number;
}

export function mapFinanceOrganizationRow(row: FinanceOrganizationRow): FinanceOrganizationEntity {
  return {
    id: row.id,
    financeTenantId: row.finance_tenant_id,
    organizationCode: row.organization_code,
    organizationName: row.organization_name,
    legalName: row.legal_name,
    registrationNumber: row.registration_number,
    taxRegistrationNumber: row.tax_registration_number,
    countryCode: row.country_code,
    baseCurrency: row.base_currency,
    currencySymbol: row.currency_symbol,
    phone: row.phone,
    email: row.email,
    website: row.website,
    addressLine1: row.address_line1,
    addressLine2: row.address_line2,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    isPrimary: row.is_primary === 1,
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