import type { D1Database } from "@cloudflare/workers-types";

import {
  mapTimelineRow,
  type CoreOwnerType,
  type TimelineEntity,
  type TimelineRow,
  type TimelineStatus,
} from "../entities/timeline.entity";

export interface CreateTimelineRecord {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  eventType: string;
  eventTitle: string;
  eventDescription: string | null;
  eventDate: string;
  referenceType: string | null;
  referenceId: string | null;
  createdBy: string | null;
}

export interface UpdateTimelineRecord extends CreateTimelineRecord {
  status: TimelineStatus;
  updatedBy: string | null;
}

export class TimelineRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<TimelineEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_timeline
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY event_date DESC, created_at DESC
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<TimelineRow>();

    return (result.results ?? []).map(mapTimelineRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<TimelineEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_timeline
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<TimelineRow>();

    return row ? mapTimelineRow(row) : null;
  }

  async create(record: CreateTimelineRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_timeline (
          id,
          tenant_id,
          owner_type,
          owner_id,
          event_type,
          event_title,
          event_description,
          event_date,
          reference_type,
          reference_id,
          status,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.ownerType,
        record.ownerId,
        record.eventType,
        record.eventTitle,
        record.eventDescription,
        record.eventDate,
        record.referenceType,
        record.referenceId,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateTimelineRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_timeline
        SET
          event_type = ?,
          event_title = ?,
          event_description = ?,
          event_date = ?,
          reference_type = ?,
          reference_id = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.eventType,
        record.eventTitle,
        record.eventDescription,
        record.eventDate,
        record.referenceType,
        record.referenceId,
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
        UPDATE core_timeline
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