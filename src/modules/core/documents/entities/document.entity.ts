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

export type CoreDocumentStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface CoreDocumentEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  documentType: string;
  documentName: string;
  documentNumber: string | null;
  issuingAuthority: string | null;
  issueDate: string | null;
  expiryDate: string | null;
  attachmentId: string | null;
  isRequired: boolean;
  isVerified: boolean;
  verifiedAt: string | null;
  verifiedBy: string | null;
  remarks: string | null;
  status: CoreDocumentStatus;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface CoreDocumentRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  document_type: string;
  document_name: string;
  document_number: string | null;
  issuing_authority: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  attachment_id: string | null;
  is_required: number;
  is_verified: number;
  verified_at: string | null;
  verified_by: string | null;
  remarks: string | null;
  status: CoreDocumentStatus;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapCoreDocumentRow(row: CoreDocumentRow): CoreDocumentEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    documentType: row.document_type,
    documentName: row.document_name,
    documentNumber: row.document_number,
    issuingAuthority: row.issuing_authority,
    issueDate: row.issue_date,
    expiryDate: row.expiry_date,
    attachmentId: row.attachment_id,
    isRequired: row.is_required === 1,
    isVerified: row.is_verified === 1,
    verifiedAt: row.verified_at,
    verifiedBy: row.verified_by,
    remarks: row.remarks,
    status: row.status,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}