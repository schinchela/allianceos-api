import type { D1Database } from "@cloudflare/workers-types";

import {
  mapNoteRow,
  type CoreOwnerType,
  type NoteEntity,
  type NoteRow,
  type NoteStatus,
  type NoteVisibility,
} from "../entities/note.entity";

export interface CreateNoteRecord {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  noteTitle: string | null;
  noteBody: string;
  noteType: string;
  visibility: NoteVisibility;
  pinned: boolean;
  createdBy: string | null;
}

export interface UpdateNoteRecord extends CreateNoteRecord {
  status: NoteStatus;
  updatedBy: string | null;
}

export class NoteRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<NoteEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_notes
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY pinned DESC, created_at DESC
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<NoteRow>();

    return (result.results ?? []).map(mapNoteRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<NoteEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_notes
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<NoteRow>();

    return row ? mapNoteRow(row) : null;
  }

  async create(record: CreateNoteRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_notes (
          id,
          tenant_id,
          owner_type,
          owner_id,
          note_title,
          note_body,
          note_type,
          visibility,
          pinned,
          status,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.ownerType,
        record.ownerId,
        record.noteTitle,
        record.noteBody,
        record.noteType,
        record.visibility,
        record.pinned ? 1 : 0,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateNoteRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_notes
        SET
          note_title = ?,
          note_body = ?,
          note_type = ?,
          visibility = ?,
          pinned = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.noteTitle,
        record.noteBody,
        record.noteType,
        record.visibility,
        record.pinned ? 1 : 0,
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
        UPDATE core_notes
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