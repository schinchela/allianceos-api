import { randomUUID } from "node:crypto";

import type {
  CoreOwnerType,
  TimelineEntity,
  TimelineStatus,
} from "../entities/timeline.entity";

import {
  TimelineRepository,
  type CreateTimelineRecord,
  type UpdateTimelineRecord,
} from "../repository/timeline.repository";

export interface CreateTimelineInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  eventType: string;
  eventTitle: string;
  eventDescription?: string | null;
  eventDate?: string | null;
  referenceType?: string | null;
  referenceId?: string | null;
  createdBy?: string | null;
}

export interface UpdateTimelineInput extends CreateTimelineInput {
  id: string;
  status?: TimelineStatus;
  updatedBy?: string | null;
}

export class TimelineService {
  constructor(private readonly repository: TimelineRepository) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<TimelineEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(tenantId: string, id: string): Promise<TimelineEntity> {
    const event = await this.repository.findById(tenantId, id);

    if (!event) {
      throw new Error("Timeline event not found.");
    }

    return event;
  }

  async create(input: CreateTimelineInput): Promise<TimelineEntity> {
    const record: CreateTimelineRecord = {
      id: randomUUID(),
      tenantId: input.tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      eventType: input.eventType.trim().toUpperCase(),
      eventTitle: input.eventTitle.trim(),
      eventDescription: input.eventDescription ?? null,
      eventDate: input.eventDate ?? new Date().toISOString(),
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(input.tenantId, record.id);
  }

  async update(input: UpdateTimelineInput): Promise<TimelineEntity> {
    const existing = await this.getById(input.tenantId, input.id);

    const record: UpdateTimelineRecord = {
      id: input.id,
      tenantId: input.tenantId,
      ownerType: existing.ownerType,
      ownerId: existing.ownerId,
      eventType: input.eventType.trim().toUpperCase(),
      eventTitle: input.eventTitle.trim(),
      eventDescription: input.eventDescription ?? null,
      eventDate: input.eventDate ?? existing.eventDate,
      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,
      createdBy: existing.createdBy,
      status: input.status ?? "ACTIVE",
      updatedBy: input.updatedBy ?? null,
    };

    await this.repository.update(record);

    return this.getById(input.tenantId, input.id);
  }

  async archive(
    tenantId: string,
    id: string,
    updatedBy: string | null,
  ): Promise<void> {
    await this.repository.archive(tenantId, id, updatedBy);
  }
}