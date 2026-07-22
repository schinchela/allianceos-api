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

export type SignatoryDocumentScope =
  | "ALL"
  | "FINANCE"
  | "HR"
  | "MEMBERSHIP"
  | "LEGAL"
  | "PROCUREMENT"
  | "SALES"
  | "PROJECTS";

export type SignatoryStatus =
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export interface SignatoryEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  signatoryName: string;
  designation: string | null;
  department: string | null;
  email: string | null;
  phone: string | null;
  documentScope: SignatoryDocumentScope;
  signatureFileId: string | null;
  sealFileId: string | null;
  isDefault: boolean;
  validFrom: string | null;
  validTo: string | null;
  remarks: string | null;
  status: SignatoryStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface SignatoryRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  signatory_name: string;
  designation: string | null;
  department: string | null;
  email: string | null;
  phone: string | null;
  document_scope: SignatoryDocumentScope;
  signature_file_id: string | null;
  seal_file_id: string | null;
  is_default: number;
  valid_from: string | null;
  valid_to: string | null;
  remarks: string | null;
  status: SignatoryStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapSignatoryRow(row: SignatoryRow): SignatoryEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    signatoryName: row.signatory_name,
    designation: row.designation,
    department: row.department,
    email: row.email,
    phone: row.phone,
    documentScope: row.document_scope,
    signatureFileId: row.signature_file_id,
    sealFileId: row.seal_file_id,
    isDefault: row.is_default === 1,
    validFrom: row.valid_from,
    validTo: row.valid_to,
    remarks: row.remarks,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}