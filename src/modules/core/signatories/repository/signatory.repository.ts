import type { D1Database } from "@cloudflare/workers-types";

import {
  mapSignatoryRow,
  type CoreOwnerType,
  type SignatoryDocumentScope,
  type SignatoryEntity,
  type SignatoryRow,
  type SignatoryStatus,
} from "../entities/signatory.entity";

export interface CreateSignatoryRecord {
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
  createdBy: string | null;
}

export interface UpdateSignatoryRecord {
  tenantId: string;
  id: string;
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
  updatedBy: string | null;
}

export class SignatoryRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<SignatoryEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_signatories
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY is_default DESC, signatory_name
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<SignatoryRow>();

    return (result.results ?? []).map(mapSignatoryRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<SignatoryEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_signatories
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<SignatoryRow>();

    return row ? mapSignatoryRow(row) : null;
  }

  async clearDefaultForScope(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
    documentScope: SignatoryDocumentScope,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_signatories
        SET
          is_default = 0,
          updated_at = CURRENT_TIMESTAMP
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
          AND document_scope = ?
        `,
      )
      .bind(tenantId, ownerType, ownerId, documentScope)
      .run();
  }

  async create(record: CreateSignatoryRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_signatories (
          id,
          tenant_id,
          owner_type,
          owner_id,
          signatory_name,
          designation,
          department,
          email,
          phone,
          document_scope,
          signature_file_id,
          seal_file_id,
          is_default,
          valid_from,
          valid_to,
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
        record.signatoryName,
        record.designation,
        record.department,
        record.email,
        record.phone,
        record.documentScope,
        record.signatureFileId,
        record.sealFileId,
        record.isDefault ? 1 : 0,
        record.validFrom,
        record.validTo,
        record.remarks,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateSignatoryRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_signatories
        SET
          signatory_name = ?,
          designation = ?,
          department = ?,
          email = ?,
          phone = ?,
          document_scope = ?,
          signature_file_id = ?,
          seal_file_id = ?,
          is_default = ?,
          valid_from = ?,
          valid_to = ?,
          remarks = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.signatoryName,
        record.designation,
        record.department,
        record.email,
        record.phone,
        record.documentScope,
        record.signatureFileId,
        record.sealFileId,
        record.isDefault ? 1 : 0,
        record.validFrom,
        record.validTo,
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
        UPDATE core_signatories
        SET
          status = 'ARCHIVED',
          is_default = 0,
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