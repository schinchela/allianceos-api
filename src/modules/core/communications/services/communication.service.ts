import { randomUUID } from "node:crypto";

import type {
  CommunicationDirection,
  CommunicationEntity,
  CommunicationStatus,
  CommunicationType,
  CoreOwnerType,
} from "../entities/communication.entity";

import {
  CommunicationRepository,
  type CreateCommunicationRecord,
  type UpdateCommunicationRecord,
} from "../repository/communication.repository";

export interface CreateCommunicationInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;

  communicationType?: CommunicationType;
  subject?: string | null;

  direction?: CommunicationDirection;

  senderName?: string | null;
  senderEmail?: string | null;
  senderPhone?: string | null;

  recipientName?: string | null;
  recipientEmail?: string | null;
  recipientPhone?: string | null;

  communicationDate?: string | null;

  referenceType?: string | null;
  referenceId?: string | null;

  remarks?: string | null;

  createdBy?: string | null;
}

export interface UpdateCommunicationInput
  extends CreateCommunicationInput {
  id: string;
  status?: CommunicationStatus;
  updatedBy?: string | null;
}

export class CommunicationService {
  constructor(
    private readonly repository: CommunicationRepository,
  ) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<CommunicationEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(
    tenantId: string,
    id: string,
  ): Promise<CommunicationEntity> {
    const communication = await this.repository.findById(tenantId, id);

    if (!communication) {
      throw new Error("Communication not found.");
    }

    return communication;
  }

  async create(
    input: CreateCommunicationInput,
  ): Promise<CommunicationEntity> {
    const record: CreateCommunicationRecord = {
      id: randomUUID(),

      tenantId: input.tenantId,

      ownerType: input.ownerType,
      ownerId: input.ownerId,

      communicationType: input.communicationType ?? "EMAIL",
      subject: input.subject ?? null,

      direction: input.direction ?? "OUTBOUND",

      senderName: input.senderName ?? null,
      senderEmail: input.senderEmail ?? null,
      senderPhone: input.senderPhone ?? null,

      recipientName: input.recipientName ?? null,
      recipientEmail: input.recipientEmail ?? null,
      recipientPhone: input.recipientPhone ?? null,

      communicationDate:
        input.communicationDate ?? new Date().toISOString(),

      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,

      remarks: input.remarks ?? null,

      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(input.tenantId, record.id);
  }

  async update(
    input: UpdateCommunicationInput,
  ): Promise<CommunicationEntity> {
    const existing = await this.getById(input.tenantId, input.id);

    const record: UpdateCommunicationRecord = {
      id: input.id,

      tenantId: input.tenantId,

      ownerType: existing.ownerType,
      ownerId: existing.ownerId,

      communicationType: input.communicationType ?? existing.communicationType,
      subject: input.subject ?? null,

      direction: input.direction ?? existing.direction,

      senderName: input.senderName ?? null,
      senderEmail: input.senderEmail ?? null,
      senderPhone: input.senderPhone ?? null,

      recipientName: input.recipientName ?? null,
      recipientEmail: input.recipientEmail ?? null,
      recipientPhone: input.recipientPhone ?? null,

      communicationDate:
        input.communicationDate ?? existing.communicationDate,

      referenceType: input.referenceType ?? null,
      referenceId: input.referenceId ?? null,

      remarks: input.remarks ?? null,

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