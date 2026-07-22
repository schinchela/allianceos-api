import type { D1Database } from "@cloudflare/workers-types";

import {
  mapCoreDocumentRow,
  type CoreDocumentEntity,
  type CoreDocumentRow,
  type CoreDocumentStatus,
  type CoreOwnerType,
} from "../entities/document.entity";

export interface CreateCoreDocumentRecord {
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
  createdBy: string | null;
}

export interface UpdateCoreDocumentRecord extends CreateCoreDocumentRecord {
  status: CoreDocumentStatus;
  updatedBy: string | null;
}

export class CoreDocumentRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<CoreDocumentEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_documents
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY document_type, document_name
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<CoreDocumentRow>();

    return (result.results ?? []).map(mapCoreDocumentRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<CoreDocumentEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_documents
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<CoreDocumentRow>();

    return row ? mapCoreDocumentRow(row) : null;
  }

  async create(record: CreateCoreDocumentRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_documents (
          id,
          tenant_id,
          owner_type,
          owner_id,
          document_type,
          document_name,
          document_number,
          issuing_authority,
          issue_date,
          expiry_date,
          attachment_id,
          is_required,
          is_verified,
          verified_at,
          verified_by,
          remarks,
          status,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.ownerType,
        record.ownerId,
        record.documentType,
        record.documentName,
        record.documentNumber,
        record.issuingAuthority,
        record.issueDate,
        record.expiryDate,
        record.attachmentId,
        record.isRequired ? 1 : 0,
        record.isVerified ? 1 : 0,
        record.verifiedAt,
        record.verifiedBy,
        record.remarks,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateCoreDocumentRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_documents
        SET
          document_type = ?,
          document_name = ?,
          document_number = ?,
          issuing_authority = ?,
          issue_date = ?,
          expiry_date = ?,
          attachment_id = ?,
          is_required = ?,
          is_verified = ?,
          verified_at = ?,
          verified_by = ?,
          remarks = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.documentType,
        record.documentName,
        record.documentNumber,
        record.issuingAuthority,
        record.issueDate,
        record.expiryDate,
        record.attachmentId,
        record.isRequired ? 1 : 0,
        record.isVerified ? 1 : 0,
        record.verifiedAt,
        record.verifiedBy,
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
        UPDATE core_documents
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