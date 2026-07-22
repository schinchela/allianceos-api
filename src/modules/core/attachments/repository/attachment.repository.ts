import type { D1Database } from "@cloudflare/workers-types";

import {
  mapAttachmentRow,
  type AttachmentEntity,
  type AttachmentRow,
  type AttachmentStatus,
  type AttachmentStorageProvider,
  type CoreOwnerType,
} from "../entities/attachment.entity";

export interface CreateAttachmentRecord {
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
  uploadedBy: string | null;
  createdBy: string | null;
}

export interface UpdateAttachmentRecord extends CreateAttachmentRecord {
  status: AttachmentStatus;
  updatedBy: string | null;
}

export class AttachmentRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<AttachmentEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_attachments
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY uploaded_at DESC
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<AttachmentRow>();

    return (result.results ?? []).map(mapAttachmentRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<AttachmentEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_attachments
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<AttachmentRow>();

    return row ? mapAttachmentRow(row) : null;
  }

  async create(record: CreateAttachmentRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_attachments (
          id,
          tenant_id,
          owner_type,
          owner_id,
          file_name,
          original_file_name,
          mime_type,
          file_extension,
          file_size,
          storage_provider,
          storage_path,
          checksum,
          version_number,
          remarks,
          status,
          uploaded_by,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?)
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.ownerType,
        record.ownerId,
        record.fileName,
        record.originalFileName,
        record.mimeType,
        record.fileExtension,
        record.fileSize,
        record.storageProvider,
        record.storagePath,
        record.checksum,
        record.versionNumber,
        record.remarks,
        record.uploadedBy,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateAttachmentRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_attachments
        SET
          file_name = ?,
          original_file_name = ?,
          mime_type = ?,
          file_extension = ?,
          file_size = ?,
          storage_provider = ?,
          storage_path = ?,
          checksum = ?,
          version_number = ?,
          remarks = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.fileName,
        record.originalFileName,
        record.mimeType,
        record.fileExtension,
        record.fileSize,
        record.storageProvider,
        record.storagePath,
        record.checksum,
        record.versionNumber,
        record.remarks,
        record.status,
        record.updatedBy,
        record.tenantId,
        record.id,
      )
      .run();
  }

  async archive(
    tenantId: string,
    id: string,
    updatedBy: string | null,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_attachments
        SET
          status = 'ARCHIVED',
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(updatedBy, tenantId, id)
      .run();
  }
}