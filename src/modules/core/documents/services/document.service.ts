import { randomUUID } from "node:crypto";

import type {
  CoreDocumentEntity,
  CoreDocumentStatus,
  CoreOwnerType,
} from "../entities/document.entity";

import {
  CoreDocumentRepository,
  type CreateCoreDocumentRecord,
  type UpdateCoreDocumentRecord,
} from "../repository/document.repository";

export interface CreateCoreDocumentInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  documentType: string;
  documentName: string;
  documentNumber?: string | null;
  issuingAuthority?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  attachmentId?: string | null;
  isRequired?: boolean;
  isVerified?: boolean;
  remarks?: string | null;
  createdBy?: string | null;
}

export interface UpdateCoreDocumentInput extends CreateCoreDocumentInput {
  id: string;
  status?: CoreDocumentStatus;
  updatedBy?: string | null;
}

export class CoreDocumentService {
  constructor(private readonly repository: CoreDocumentRepository) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<CoreDocumentEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(tenantId: string, id: string): Promise<CoreDocumentEntity> {
    const document = await this.repository.findById(tenantId, id);

    if (!document) {
      throw new Error("Document not found.");
    }

    return document;
  }

  async create(input: CreateCoreDocumentInput): Promise<CoreDocumentEntity> {
    const verifiedAt = input.isVerified ? new Date().toISOString() : null;

    const record: CreateCoreDocumentRecord = {
      id: randomUUID(),
      tenantId: input.tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      documentType: input.documentType.trim().toUpperCase(),
      documentName: input.documentName.trim(),
      documentNumber: input.documentNumber ?? null,
      issuingAuthority: input.issuingAuthority ?? null,
      issueDate: input.issueDate ?? null,
      expiryDate: input.expiryDate ?? null,
      attachmentId: input.attachmentId ?? null,
      isRequired: input.isRequired ?? false,
      isVerified: input.isVerified ?? false,
      verifiedAt,
      verifiedBy: input.isVerified ? input.createdBy ?? null : null,
      remarks: input.remarks ?? null,
      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(input.tenantId, record.id);
  }

  async update(input: UpdateCoreDocumentInput): Promise<CoreDocumentEntity> {
    const existing = await this.getById(input.tenantId, input.id);

    const isNowVerified = input.isVerified ?? false;
    const wasVerified = existing.isVerified;

    const record: UpdateCoreDocumentRecord = {
      id: input.id,
      tenantId: input.tenantId,
      ownerType: existing.ownerType,
      ownerId: existing.ownerId,
      documentType: input.documentType.trim().toUpperCase(),
      documentName: input.documentName.trim(),
      documentNumber: input.documentNumber ?? null,
      issuingAuthority: input.issuingAuthority ?? null,
      issueDate: input.issueDate ?? null,
      expiryDate: input.expiryDate ?? null,
      attachmentId: input.attachmentId ?? null,
      isRequired: input.isRequired ?? false,
      isVerified: isNowVerified,
      verifiedAt:
        isNowVerified && !wasVerified
          ? new Date().toISOString()
          : existing.verifiedAt,
      verifiedBy:
        isNowVerified && !wasVerified
          ? input.updatedBy ?? null
          : existing.verifiedBy,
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