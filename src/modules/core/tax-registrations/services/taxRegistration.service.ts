import { randomUUID } from "node:crypto";

import type {
  CoreOwnerType,
  TaxRegistrationEntity,
  TaxRegistrationStatus,
} from "../entities/taxRegistration.entity";

import {
  TaxRegistrationRepository,
  type CreateTaxRegistrationRecord,
  type UpdateTaxRegistrationRecord,
} from "../repository/taxRegistration.repository";

export interface CreateTaxRegistrationInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  registrationType: string;
  registrationNumber: string;
  registrationName?: string | null;
  issuingAuthority?: string | null;
  countryCode: string;
  issueDate?: string | null;
  validFrom?: string | null;
  validTo?: string | null;
  isDefault?: boolean;
  isVerified?: boolean;
  remarks?: string | null;
  createdBy?: string | null;
}

export interface UpdateTaxRegistrationInput extends CreateTaxRegistrationInput {
  id: string;
  status?: TaxRegistrationStatus;
  updatedBy?: string | null;
}

export class TaxRegistrationService {
  constructor(private readonly repository: TaxRegistrationRepository) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<TaxRegistrationEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(
    tenantId: string,
    id: string,
  ): Promise<TaxRegistrationEntity> {
    const registration = await this.repository.findById(tenantId, id);

    if (!registration) {
      throw new Error("Tax registration not found.");
    }

    return registration;
  }

  async create(
    input: CreateTaxRegistrationInput,
  ): Promise<TaxRegistrationEntity> {
    const registrationType = input.registrationType.trim().toUpperCase();

    if (input.isDefault) {
      await this.repository.clearDefaultForType(
        input.tenantId,
        input.ownerType,
        input.ownerId,
        registrationType,
      );
    }

    const record: CreateTaxRegistrationRecord = {
      id: randomUUID(),
      tenantId: input.tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      registrationType,
      registrationNumber: input.registrationNumber.trim(),
      registrationName: input.registrationName ?? null,
      issuingAuthority: input.issuingAuthority ?? null,
      countryCode: input.countryCode.trim().toUpperCase(),
      issueDate: input.issueDate ?? null,
      validFrom: input.validFrom ?? null,
      validTo: input.validTo ?? null,
      isDefault: input.isDefault ?? false,
      isVerified: input.isVerified ?? false,
      remarks: input.remarks ?? null,
      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(input.tenantId, record.id);
  }

  async update(
    input: UpdateTaxRegistrationInput,
  ): Promise<TaxRegistrationEntity> {
    const existing = await this.getById(input.tenantId, input.id);
    const registrationType = input.registrationType.trim().toUpperCase();

    if (input.isDefault) {
      await this.repository.clearDefaultForType(
        input.tenantId,
        existing.ownerType,
        existing.ownerId,
        registrationType,
      );
    }

    const record: UpdateTaxRegistrationRecord = {
      id: input.id,
      tenantId: input.tenantId,
      ownerType: existing.ownerType,
      ownerId: existing.ownerId,
      registrationType,
      registrationNumber: input.registrationNumber.trim(),
      registrationName: input.registrationName ?? null,
      issuingAuthority: input.issuingAuthority ?? null,
      countryCode: input.countryCode.trim().toUpperCase(),
      issueDate: input.issueDate ?? null,
      validFrom: input.validFrom ?? null,
      validTo: input.validTo ?? null,
      isDefault: input.isDefault ?? false,
      isVerified: input.isVerified ?? false,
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