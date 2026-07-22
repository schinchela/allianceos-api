import { randomUUID } from "node:crypto";

import type { D1Database } from "@cloudflare/workers-types";

import type { CreateContactDto, UpdateContactDto } from "../dto/contact.dto";

import {
  mapContactRow,
  type ContactEntity,
  type ContactRoleCode,
  type ContactRoleRow,
  type ContactRow,
} from "../entities/contact.entity";

export class ContactRepository {
  constructor(private readonly db: D1Database) {}

  async list(tenantId: string): Promise<ContactEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM contacts
        WHERE tenant_id = ?
        ORDER BY display_name
        `,
      )
      .bind(tenantId)
      .all<ContactRow>();

    return this.attachRoles(tenantId, result.results ?? []);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<ContactEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM contacts
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(tenantId, id)
      .first<ContactRow>();

    if (!row) return null;

    const roles = await this.findRolesForContact(tenantId, row.id);

    return mapContactRow(row, roles);
  }

  async findByOwner(
    tenantId: string,
    ownerType: string,
    ownerId: string,
  ): Promise<ContactEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM contacts
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        ORDER BY is_primary DESC, display_name
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .all<ContactRow>();

    return this.attachRoles(tenantId, result.results ?? []);
  }

  async findByCode(
    tenantId: string,
    contactCode: string,
  ): Promise<ContactEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM contacts
        WHERE tenant_id = ?
          AND contact_code = ?
        `,
      )
      .bind(tenantId, contactCode)
      .first<ContactRow>();

    if (!row) return null;

    const roles = await this.findRolesForContact(tenantId, row.id);

    return mapContactRow(row, roles);
  }

  async clearPrimary(
    tenantId: string,
    ownerType: string,
    ownerId: string,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE contacts
        SET
          is_primary = 0,
          updated_at = CURRENT_TIMESTAMP
        WHERE tenant_id = ?
          AND owner_type = ?
          AND owner_id = ?
        `,
      )
      .bind(tenantId, ownerType, ownerId)
      .run();
  }

  async create(
    tenantId: string,
    createdBy: string | null,
    dto: CreateContactDto,
  ): Promise<ContactEntity> {
    const id = `con_${randomUUID()}`;

    await this.db
      .prepare(
        `
        INSERT INTO contacts (
          id,
          tenant_id,
          owner_type,
          owner_id,
          contact_code,
          salutation,
          first_name,
          middle_name,
          last_name,
          display_name,
          designation,
          email,
          mobile,
          alternate_mobile,
          office_phone,
          extension_number,
          preferred_language,
          preferred_contact_method,
          is_primary,
          status,
          version,
          created_by,
          updated_by
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?
        )
        `,
      )
      .bind(
        id,
        tenantId,
        dto.ownerType,
        dto.ownerId,
        dto.contactCode,
        dto.salutation ?? null,
        dto.firstName,
        dto.middleName ?? null,
        dto.lastName,
        dto.displayName,
        dto.designation ?? null,
        dto.email ?? null,
        dto.mobile ?? null,
        dto.alternateMobile ?? null,
        dto.officePhone ?? null,
        dto.extensionNumber ?? null,
        dto.preferredLanguage ?? null,
        dto.preferredContactMethod ?? null,
        dto.isPrimary ? 1 : 0,
        dto.status ?? "ACTIVE",
        1,
        createdBy,
        createdBy,
      )
      .run();

    await this.replaceRoles(tenantId, id, dto.roles ?? []);

    const contact = await this.findById(tenantId, id);

    if (!contact) {
      throw new Error("Failed to create contact.");
    }

    return contact;
  }

  async update(
    tenantId: string,
    id: string,
    updatedBy: string | null,
    dto: UpdateContactDto,
  ): Promise<ContactEntity> {
    const existing = await this.findById(tenantId, id);

    if (!existing) {
      throw new Error("Contact not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE contacts
        SET
          salutation = ?,
          first_name = ?,
          middle_name = ?,
          last_name = ?,
          display_name = ?,
          designation = ?,
          email = ?,
          mobile = ?,
          alternate_mobile = ?,
          office_phone = ?,
          extension_number = ?,
          preferred_language = ?,
          preferred_contact_method = ?,
          is_primary = ?,
          status = ?,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        dto.salutation !== undefined ? dto.salutation : existing.salutation,
        dto.firstName ?? existing.firstName,
        dto.middleName !== undefined ? dto.middleName : existing.middleName,
        dto.lastName ?? existing.lastName,
        dto.displayName ?? existing.displayName,
        dto.designation !== undefined ? dto.designation : existing.designation,
        dto.email !== undefined ? dto.email : existing.email,
        dto.mobile !== undefined ? dto.mobile : existing.mobile,
        dto.alternateMobile !== undefined
          ? dto.alternateMobile
          : existing.alternateMobile,
        dto.officePhone !== undefined ? dto.officePhone : existing.officePhone,
        dto.extensionNumber !== undefined
          ? dto.extensionNumber
          : existing.extensionNumber,
        dto.preferredLanguage !== undefined
          ? dto.preferredLanguage
          : existing.preferredLanguage,
        dto.preferredContactMethod !== undefined
          ? dto.preferredContactMethod
          : existing.preferredContactMethod,
        dto.isPrimary === undefined
          ? existing.isPrimary
            ? 1
            : 0
          : dto.isPrimary
            ? 1
            : 0,
        dto.status ?? existing.status,
        updatedBy,
        tenantId,
        id,
      )
      .run();

    if (dto.roles !== undefined) {
      await this.replaceRoles(tenantId, id, dto.roles);
    }

    const updated = await this.findById(tenantId, id);

    if (!updated) {
      throw new Error("Failed to update contact.");
    }

    return updated;
  }

  async delete(
    tenantId: string,
    id: string,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        DELETE
        FROM contacts
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(tenantId, id)
      .run();
  }

  private async attachRoles(
    tenantId: string,
    rows: ContactRow[],
  ): Promise<ContactEntity[]> {
    if (rows.length === 0) return [];

    const contacts = await Promise.all(
      rows.map(async (row) => {
        const roles = await this.findRolesForContact(tenantId, row.id);
        return mapContactRow(row, roles);
      }),
    );

    return contacts;
  }

  private async findRolesForContact(
    tenantId: string,
    contactId: string,
  ): Promise<ContactRoleCode[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM contact_roles
        WHERE tenant_id = ?
          AND contact_id = ?
        ORDER BY role_code
        `,
      )
      .bind(tenantId, contactId)
      .all<ContactRoleRow>();

    return (result.results ?? []).map((row) => row.role_code);
  }

  private async replaceRoles(
    tenantId: string,
    contactId: string,
    roles: ContactRoleCode[],
  ): Promise<void> {
    await this.db
      .prepare(
        `
        DELETE
        FROM contact_roles
        WHERE tenant_id = ?
          AND contact_id = ?
        `,
      )
      .bind(tenantId, contactId)
      .run();

    const uniqueRoles = Array.from(new Set(roles));

    for (const role of uniqueRoles) {
      await this.db
        .prepare(
          `
          INSERT INTO contact_roles (
            id,
            tenant_id,
            contact_id,
            role_code
          )
          VALUES (?, ?, ?, ?)
          `,
        )
        .bind(
          `crole_${randomUUID()}`,
          tenantId,
          contactId,
          role,
        )
        .run();
    }
  }
}