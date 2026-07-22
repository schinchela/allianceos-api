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

export type AttachmentStorageProvider = "R2" | "S3" | "LOCAL";

export type AttachmentStatus = "ACTIVE" | "INACTIVE" | "ARCHIVED";

export interface AttachmentEntity {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  fileExtension: string | null;
  fileSize: number;
  storageProvider: AttachmentStorageProvider;
  storagePath: string;
  checksum: string | null;
  versionNumber: number;
  remarks: string | null;
  status: AttachmentStatus;
  uploadedAt: string;
  uploadedBy: string | null;
  createdAt: string;
  createdBy: string | null;
  updatedAt: string;
  updatedBy: string | null;
}

export interface AttachmentRow {
  id: string;
  tenant_id: string;
  owner_type: CoreOwnerType;
  owner_id: string;
  file_name: string;
  original_file_name: string;
  mime_type: string;
  file_extension: string | null;
  file_size: number;
  storage_provider: AttachmentStorageProvider;
  storage_path: string;
  checksum: string | null;
  version_number: number;
  remarks: string | null;
  status: AttachmentStatus;
  uploaded_at: string;
  uploaded_by: string | null;
  created_at: string;
  created_by: string | null;
  updated_at: string;
  updated_by: string | null;
}

export function mapAttachmentRow(row: AttachmentRow): AttachmentEntity {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    ownerType: row.owner_type,
    ownerId: row.owner_id,
    fileName: row.file_name,
    originalFileName: row.original_file_name,
    mimeType: row.mime_type,
    fileExtension: row.file_extension,
    fileSize: row.file_size,
    storageProvider: row.storage_provider,
    storagePath: row.storage_path,
    checksum: row.checksum,
    versionNumber: row.version_number,
    remarks: row.remarks,
    status: row.status,
    uploadedAt: row.uploaded_at,
    uploadedBy: row.uploaded_by,
    createdAt: row.created_at,
    createdBy: row.created_by,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by,
  };
}