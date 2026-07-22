import { randomUUID } from "node:crypto";

import type {
  CoreOwnerType,
  SignatoryDocumentScope,
  SignatoryEntity,
  SignatoryStatus,
} from "../entities/signatory.entity";

import {
  SignatoryRepository,
  type CreateSignatoryRecord,
  type UpdateSignatoryRecord,
} from "../repository/signatory.repository";

export interface CreateSignatoryInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;

  signatoryName: string;

  designation?: string | null;
  department?: string | null;

  email?: string | null;
  phone?: string | null;

  documentScope?: SignatoryDocumentScope;

  signatureFileId?: string | null;
  sealFileId?: string | null;

  isDefault?: boolean;

  validFrom?: string | null;
  validTo?: string | null;

  remarks?: string | null;

  createdBy?: string | null;
}

export interface UpdateSignatoryInput {
  tenantId: string;
  id: string;

  signatoryName: string;

  designation?: string | null;
  department?: string | null;

  email?: string | null;
  phone?: string | null;

  documentScope: SignatoryDocumentScope;

  signatureFileId?: string | null;
  sealFileId?: string | null;

  isDefault?: boolean;

  validFrom?: string | null;
  validTo?: string | null;

  remarks?: string | null;

  status?: SignatoryStatus;

  updatedBy?: string | null;
}

export class SignatoryService {
  constructor(
    private readonly repository: SignatoryRepository,
  ) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<SignatoryEntity[]> {
    return this.repository.list(
      tenantId,
      ownerType,
      ownerId,
    );
  }

  async getById(
    tenantId: string,
    id: string,
  ): Promise<SignatoryEntity> {
    const signatory = await this.repository.findById(
      tenantId,
      id,
    );

    if (!signatory) {
      throw new Error("Signatory not found.");
    }

    return signatory;
  }

  async create(
    input: CreateSignatoryInput,
  ): Promise<SignatoryEntity> {
    if (input.isDefault) {
      await this.repository.clearDefaultForScope(
        input.tenantId,
        input.ownerType,
        input.ownerId,
        input.documentScope ?? "ALL",
      );
    }

    const record: CreateSignatoryRecord = {
      id: randomUUID(),

      tenantId: input.tenantId,

      ownerType: input.ownerType,
      ownerId: input.ownerId,

      signatoryName: input.signatoryName,

      designation: input.designation ?? null,
      department: input.department ?? null,

      email: input.email ?? null,
      phone: input.phone ?? null,

      documentScope: input.documentScope ?? "ALL",

      signatureFileId: input.signatureFileId ?? null,
      sealFileId: input.sealFileId ?? null,

      isDefault: input.isDefault ?? false,

      validFrom: input.validFrom ?? null,
      validTo: input.validTo ?? null,

      remarks: input.remarks ?? null,

      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(
      input.tenantId,
      record.id,
    );
  }

  async update(
    input: UpdateSignatoryInput,
  ): Promise<SignatoryEntity> {
    const existing = await this.getById(
      input.tenantId,
      input.id,
    );

    if (input.isDefault) {
      await this.repository.clearDefaultForScope(
        input.tenantId,
        existing.ownerType,
        existing.ownerId,
        input.documentScope,
      );
    }

    const record: UpdateSignatoryRecord = {
      tenantId: input.tenantId,
      id: input.id,

      signatoryName: input.signatoryName,

      designation: input.designation ?? null,
      department: input.department ?? null,

      email: input.email ?? null,
      phone: input.phone ?? null,

      documentScope: input.documentScope,

      signatureFileId: input.signatureFileId ?? null,
      sealFileId: input.sealFileId ?? null,

      isDefault: input.isDefault ?? false,

      validFrom: input.validFrom ?? null,
      validTo: input.validTo ?? null,

      remarks: input.remarks ?? null,

      status: input.status ?? "ACTIVE",

      updatedBy: input.updatedBy ?? null,
    };

    await this.repository.update(record);

    return this.getById(
      input.tenantId,
      input.id,
    );
  }

  async archive(
    tenantId: string,
    id: string,
    updatedBy: string | null,
  ): Promise<void> {
    await this.repository.archive(
      tenantId,
      id,
      updatedBy,
    );
  }
}