export type CoreOwnerType =
  | "ASSOCIATION"
  | "PARTY"
  | "COMPANY"
  | "BRANCH"
  | "EMPLOYEE"
  | "MEMBER"
  | "CUSTOMER"
  | "VENDOR"
  | "PROJECT"
  | "WAREHOUSE"
  | "ASSET";

export type TaxRegistrationStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface TaxRegistrationEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  registrationType: string;
  registrationNumber: string;
  registrationName: string | null;
  issuingAuthority: string | null;
  countryCode: string;
  issueDate: string | null;
  validFrom: string | null;
  validTo: string | null;
  isDefault: boolean;
  isVerified: boolean;
  remarks: string | null;
  status: TaxRegistrationStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface TaxRegistrationRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  registration_type: string;
  registration_number: string;
  registration_name: string | null;
  issuing_authority: string | null;
  country_code: string;
  issue_date: string | null;
  valid_from: string | null;
  valid_to: string | null;
  is_default: number;
  is_verified: number;
  remarks: string | null;
  status: TaxRegistrationStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapTaxRegistrationRow(
  row: TaxRegistrationRow,
): TaxRegistrationEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    registrationType: row.registration_type,
    registrationNumber: row.registration_number,
    registrationName: row.registration_name,
    issuingAuthority: row.issuing_authority,
    countryCode: row.country_code,
    issueDate: row.issue_date,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    isDefault: row.is_default === 1,
    isVerified: row.is_verified === 1,
    remarks: row.remarks,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}