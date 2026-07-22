export type ContactOwnerType =
  | "PARTY"
  | "EMPLOYEE"
  | "MEMBER"
  | "WAREHOUSE"
  | "PROJECT"
  | "BANK"
  | "ASSET"
  | "OTHER";

export type ContactStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export type ContactRoleCode =
  | "PRIMARY"
  | "BILLING"
  | "FINANCE"
  | "PURCHASE"
  | "SALES"
  | "TECHNICAL"
  | "LEGAL"
  | "HR"
  | "COMPLIANCE"
  | "ADMINISTRATOR"
  | "DIRECTOR"
  | "AUTHORIZED_SIGNATORY"
  | "GST"
  | "TDS"
  | "PAYROLL"
  | "BANKING"
  | "PROJECT"
  | "LOGISTICS"
  | "WAREHOUSE"
  | "QUALITY"
  | "OTHER";

export interface ContactEntity {
  id: string;
  tenantId: string;
  ownerType: ContactOwnerType;
  ownerId: string;
  contactCode: string;
  salutation: string | null;
  firstName: string;
  middleName: string | null;
  lastName: string;
  displayName: string;
  designation: string | null;
  email: string | null;
  mobile: string | null;
  alternateMobile: string | null;
  officePhone: string | null;
  extensionNumber: string | null;
  preferredLanguage: string | null;
  preferredContactMethod: string | null;
  isPrimary: boolean;
  status: ContactStatus;
  version: number;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
  roles: ContactRoleCode[];
}

export interface ContactRow {
  id: string;
  tenant_id: string;
  owner_type: ContactOwnerType;
  owner_id: string;
  contact_code: string;
  salutation: string | null;
  first_name: string;
  middle_name: string | null;
  last_name: string;
  display_name: string;
  designation: string | null;
  email: string | null;
  mobile: string | null;
  alternate_mobile: string | null;
  office_phone: string | null;
  extension_number: string | null;
  preferred_language: string | null;
  preferred_contact_method: string | null;
  is_primary: number;
  status: ContactStatus;
  version: number;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export interface ContactRoleEntity {
  id: string;
  tenantId: string;
  contactId: string;
  roleCode: ContactRoleCode;
  createdAt: string;
}

export interface ContactRoleRow {
  id: string;
  tenant_id: string;
  contact_id: string;
  role_code: ContactRoleCode;
  created_at: string;
}

export function mapContactRow(
  row: ContactRow,
  roles: ContactRoleCode[] = [],
): ContactEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    contactCode: row.contact_code,
    salutation: row.salutation,
    firstName: row.first_name,
    middleName: row.middle_name,
    lastName: row.last_name,
    displayName: row.display_name,
    designation: row.designation,
    email: row.email,
    mobile: row.mobile,
    alternateMobile: row.alternate_mobile,
    officePhone: row.office_phone,
    extensionNumber: row.extension_number,
    preferredLanguage: row.preferred_language,
    preferredContactMethod: row.preferred_contact_method,
    isPrimary: Boolean(row.is_primary),
    status: row.status,
    version: row.version,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
    roles,
  };
}

export function mapContactRoleRow(row: ContactRoleRow): ContactRoleEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    contactId: row.contact_id,
    roleCode: row.role_code,
    createdAt: row.created_at,
  };
}