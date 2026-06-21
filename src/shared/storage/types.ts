export type FileStorageProvider = "R2" | "LOCAL";

export type FileStorageInput = {
  associationId: string;

  provider: FileStorageProvider;

  moduleName: string;
  entityType: string;
  entityId: string;

  storageKey: string;

  originalFileName: string;

  mimeType?: string | null;
  fileSize?: number | null;
  checksum?: string | null;

  uploadedBy?: string | null;
};

export type FileStorageRow = {
  id: string;

  association_id: string;

  provider: FileStorageProvider;

  module_name: string;
  entity_type: string;
  entity_id: string;

  storage_key: string;

  original_file_name: string;

  mime_type: string | null;
  file_size: number | null;
  checksum: string | null;

  uploaded_by: string | null;
  uploaded_at: string;

  is_deleted: number;

  created_at: string;
  updated_at: string;
};