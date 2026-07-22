import type { D1Database } from "@cloudflare/workers-types";

import {
  mapTaxRegistrationRow,
  type CoreOwnerType,
  type TaxRegistrationEntity,
  type TaxRegistrationRow,
  type TaxRegistrationStatus,
} from "../entities/taxRegistration.entity";

export interface CreateTaxRegistrationRecord {
  id: string;
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  registrationType: string;
  registrationNumber: string;
  registrationName: string | null;
  issuingAuthority: string | null;
  countryCode: string;
  issueDate: string | null;
  validFrom: string | null;
  validTo: string | null;
  isDefault: boolean;
  isVerified: boolean;
  remarks: string | null;
  createdBy: string | null;
}

export interface UpdateTaxRegistrationRecord extends CreateTaxRegistrationRecord {
  status: TaxRegistrationStatus;
  updatedBy: string | null;
}

export class TaxRegistrationRepository {
  constructor(private readonly db: D1Database) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<TaxRegistrationEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM core_tax_registrations
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY is_default DESC, registration_type, registration_number
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<TaxRegistrationRow>();

    return (result.results ?? []).map(mapTaxRegistrationRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<TaxRegistrationEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM core_tax_registrations
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
        `,
      )
      .bind(tenantId, id)
      .first<TaxRegistrationRow>();

    return row ? mapTaxRegistrationRow(row) : null;
  }

  async clearDefaultForType(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
    registrationType: string,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_tax_registrations
        SET
          is_default = 0,
          updated_at = CURRENT_TIMESTAMP
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
          AND registration_type = ?
        `,
      )
      .bind(tenantId, ownerType, ownerId, registrationType)
      .run();
  }

  async create(record: CreateTaxRegistrationRecord): Promise<void> {
    await this.db
      .prepare(
        `
        INSERT INTO core_tax_registrations (
          id,
          tenant_id,
          owner_type,
          owner_id,
          registration_type,
          registration_number,
          registration_name,
          issuing_authority,
          country_code,
          issue_date,
          valid_from,
          valid_to,
          is_default,
          is_verified,
          remarks,
          status,
          created_by,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
        `,
      )
      .bind(
        record.id,
        record.tenantId,
        record.ownerType,
        record.ownerId,
        record.registrationType,
        record.registrationNumber,
        record.registrationName,
        record.issuingAuthority,
        record.countryCode,
        record.issueDate,
        record.validFrom,
        record.validTo,
        record.isDefault ? 1 : 0,
        record.isVerified ? 1 : 0,
        record.remarks,
        record.createdBy,
        record.createdBy,
      )
      .run();
  }

  async update(record: UpdateTaxRegistrationRecord): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE core_tax_registrations
        SET
          registration_type = ?,
          registration_number = ?,
          registration_name = ?,
          issuing_authority = ?,
          country_code = ?,
          issue_date = ?,
          valid_from = ?,
          valid_to = ?,
          is_default = ?,
          is_verified = ?,
          remarks = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        record.registrationType,
        record.registrationNumber,
        record.registrationName,
        record.issuingAuthority,
        record.countryCode,
        record.issueDate,
        record.validFrom,
        record.validTo,
        record.isDefault ? 1 : 0,
        record.isVerified ? 1 : 0,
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
        UPDATE core_tax_registrations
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