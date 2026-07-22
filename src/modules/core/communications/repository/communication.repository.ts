import type { D1Database } from "@cloudflare/workers-types";

import {
  mapCommunicationRow,
  type CommunicationDirection,
  type CommunicationEntity,
  type CommunicationRow,
  type CommunicationStatus,
  type CommunicationType,
  type CoreOwnerType,
} from "../entities/communication.entity";

export interface CreateCommunicationRecord {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  communicationType: CommunicationType;
  subject: string | null;
  direction: CommunicationDirection;
  senderName: string | null;
  senderEmail: string | null;
  senderPhone: string | null;
  recipientName: string | null;
  recipientEmail: string | null;
  recipientPhone: string | null;
  communicationDate: string;
  referenceType: string | null;
  referenceId: string | null;
  remarks: string | null;
  createdBy: string | null;
}

export interface UpdateCommunicationRecord extends CreateCommunicationRecord {
  status: CommunicationStatus;
  updatedBy: string | null;
}

export class CommunicationRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<CommunicationEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_communications
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY communication_date DESC, created_at DESC
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<CommunicationRow>();

    return (result.results ?? []).map(mapCommunicationRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<CommunicationEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_communications
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<CommunicationRow>();

    return row ? mapCommunicationRow(row) : null;
  }

  async create(record: CreateCommunicationRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_communications (
          id,
          tenant_id,
          owner_type,
          owner_id,
          communication_type,
          subject,
          direction,
          sender_name,
          sender_email,
          sender_phone,
          recipient_name,
          recipient_email,
          recipient_phone,
          communication_date,
          reference_type,
          reference_id,
          remarks,
          status,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.ownerType,
        record.ownerId,
        record.communicationType,
        record.subject,
        record.direction,
        record.senderName,
        record.senderEmail,
        record.senderPhone,
        record.recipientName,
        record.recipientEmail,
        record.recipientPhone,
        record.communicationDate,
        record.referenceType,
        record.referenceId,
        record.remarks,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateCommunicationRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_communications
        SET
          communication_type = ?,
          subject = ?,
          direction = ?,
          sender_name = ?,
          sender_email = ?,
          sender_phone = ?,
          recipient_name = ?,
          recipient_email = ?,
          recipient_phone = ?,
          communication_date = ?,
          reference_type = ?,
          reference_id = ?,
          remarks = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.communicationType,
        record.subject,
        record.direction,
        record.senderName,
        record.senderEmail,
        record.senderPhone,
        record.recipientName,
        record.recipientEmail,
        record.recipientPhone,
        record.communicationDate,
        record.referenceType,
        record.referenceId,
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
        UPDATE core_communications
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