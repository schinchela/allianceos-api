import { randomUUID } from "node:crypto";

import type {
  AttachmentEntity,
  AttachmentStatus,
  AttachmentStorageProvider,
  CoreOwnerType,
} from "../entities/attachment.entity";

import {
  AttachmentRepository,
  type CreateAttachmentRecord,
  type UpdateAttachmentRecord,
} from "../repository/attachment.repository";

export interface CreateAttachmentInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  fileExtension?: string | null;
  fileSize: number;
  storageProvider?: AttachmentStorageProvider;
  storagePath: string;
  checksum?: string | null;
  versionNumber?: number;
  remarks?: string | null;
  uploadedBy?: string | null;
  createdBy?: string | null;
}

export interface UpdateAttachmentInput extends CreateAttachmentInput {
  id: string;
  status?: AttachmentStatus;
  updatedBy?: string | null;
}

export class AttachmentService {
  constructor(private readonly repository: AttachmentRepository) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<AttachmentEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(tenantId: string, id: string): Promise<AttachmentEntity> {
    const attachment = await this.repository.findById(tenantId, id);

    if (!attachment) {
      throw new Error("Attachment not found.");
    }

    return attachment;
  }

  async create(input: CreateAttachmentInput): Promise<AttachmentEntity> {
    const record: CreateAttachmentRecord = {
      id: randomUUID(),
      tenantId: input.tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      fileName: input.fileName.trim(),
      originalFileName: input.originalFileName.trim(),
      mimeType: input.mimeType.trim(),
      fileExtension: input.fileExtension ?? null,
      fileSize: input.fileSize,
      storageProvider: input.storageProvider ?? "R2",
      storagePath: input.storagePath.trim(),
      checksum: input.checksum ?? null,
      versionNumber: input.versionNumber ?? 1,
      remarks: input.remarks ?? null,
      uploadedBy: input.uploadedBy ?? input.createdBy ?? null,
      createdBy: input.createdBy ?? input.uploadedBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(input.tenantId, record.id);
  }

  async update(input: UpdateAttachmentInput): Promise<AttachmentEntity> {
    const existing = await this.getById(input.tenantId, input.id);

    const record: UpdateAttachmentRecord = {
      id: input.id,
      tenantId: input.tenantId,
      ownerType: existing.ownerType,
      ownerId: existing.ownerId,
      fileName: input.fileName.trim(),
      originalFileName: input.originalFileName.trim(),
      mimeType: input.mimeType.trim(),
      fileExtension: input.fileExtension ?? null,
      fileSize: input.fileSize,
      storageProvider: input.storageProvider ?? "R2",
      storagePath: input.storagePath.trim(),
      checksum: input.checksum ?? null,
      versionNumber: input.versionNumber ?? existing.versionNumber,
      remarks: input.remarks ?? null,
      uploadedBy: existing.uploadedBy,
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