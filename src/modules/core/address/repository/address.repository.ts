import { randomUUID } from "node:crypto";

import type { D1Database } from "@cloudflare/workers-types";

import type { CreateAddressDto, UpdateAddressDto } from "../dto/address.dto";
import {
  mapAddressRow,
  type AddressEntity,
  type AddressRow,
} from "../entities/address.entity";

export class AddressRepository {
  constructor(private readonly db: D1Database) {}

  async list(tenantId: string): Promise<AddressEntity[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM addresses
        WHERE tenant_id = ?
        ORDER BY created_at DESC
        `,
      )
      .bind(tenantId)
      .all<AddressRow>();

    return (result.results ?? []).map(mapAddressRow);
  }

  async findById(
    tenantId: string,
    id: string,
  ): Promise<AddressEntity | null> {
    const row = await this.db
      .prepare(
        `
        SELECT *
        FROM addresses
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(tenantId, id)
      .first<AddressRow>();

    return row ? mapAddressRow(row) : null;
  }

  async create(
    tenantId: string,
    createdBy: string | null,
    dto: CreateAddressDto,
  ): Promise<AddressEntity> {
    const id = randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO addresses (
          id,
          tenant_id,
          owner_type,
          owner_id,
          address_type,
          line1,
          line2,
          landmark,
          locality,
          city,
          district,
          state,
          postal_code,
          country_code,
          latitude,
          longitude,
          is_default,
          status,
          version,
          created_by,
          updated_by
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?
        )
        `,
      )
      .bind(
        id,
        tenantId,
        dto.ownerType,
        dto.ownerId,
        dto.addressType,
        dto.line1,
        dto.line2 ?? null,
        dto.landmark ?? null,
        dto.locality ?? null,
        dto.city ?? null,
        dto.district ?? null,
        dto.state ?? null,
        dto.postalCode ?? null,
        dto.countryCode,
        dto.latitude ?? null,
        dto.longitude ?? null,
        dto.isDefault ? 1 : 0,
        dto.status ?? "ACTIVE",
        1,
        createdBy,
        createdBy,
      )
      .run();

    const address = await this.findById(tenantId, id);

    if (!address) {
      throw new Error("Failed to create address.");
    }

    return address;
  }

  async update(
    tenantId: string,
    id: string,
    updatedBy: string | null,
    dto: UpdateAddressDto,
  ): Promise<AddressEntity> {
    const existing = await this.findById(tenantId, id);

    if (!existing) {
      throw new Error("Address not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE addresses
        SET
          address_type = ?,
          line1 = ?,
          line2 = ?,
          landmark = ?,
          locality = ?,
          city = ?,
          district = ?,
          state = ?,
          postal_code = ?,
          country_code = ?,
          latitude = ?,
          longitude = ?,
          is_default = ?,
          status = ?,
          version = version + 1,
          updated_at = CURRENT_TIMESTAMP,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(
        dto.addressType ?? existing.addressType,
        dto.line1 ?? existing.line1,
        dto.line2 ?? existing.line2,
        dto.landmark ?? existing.landmark,
        dto.locality ?? existing.locality,
        dto.city ?? existing.city,
        dto.district ?? existing.district,
        dto.state ?? existing.state,
        dto.postalCode ?? existing.postalCode,
        dto.countryCode ?? existing.countryCode,
        dto.latitude ?? existing.latitude,
        dto.longitude ?? existing.longitude,
        dto.isDefault === undefined
          ? existing.isDefault
            ? 1
            : 0
          : dto.isDefault
            ? 1
            : 0,
        dto.status ?? existing.status,
        updatedBy,
        tenantId,
        id,
      )
      .run();

    return (await this.findById(tenantId, id))!;
  }

  async delete(
    tenantId: string,
    id: string,
  ): Promise<void> {
    await this.db
      .prepare(
        `
        DELETE
        FROM addresses
        WHERE tenant_id = ?
          AND id = ?
        `,
      )
      .bind(tenantId, id)
      .run();
  }
async findByOwner(
  tenantId: string,
  ownerType: string,
  ownerId: string,
): Promise<AddressEntity[]> {
  const result = await this.db
    .prepare(
      `
      SELECT *
      FROM addresses
      WHERE tenant_id = ?
        AND owner_type = ?
        AND owner_id = ?
      ORDER BY address_type, created_at
      `,
    )
    .bind(tenantId, ownerType, ownerId)
    .all<AddressRow>();

  return (result.results ?? []).map(mapAddressRow);
}
async findDefault(
  tenantId: string,
  ownerType: string,
  ownerId: string,
  addressType: string,
): Promise<AddressEntity | null> {
  const row = await this.db
    .prepare(
      `
      SELECT *
      FROM addresses
      WHERE tenant_id = ?
        AND owner_type = ?
        AND owner_id = ?
        AND address_type = ?
        AND is_default = 1
      LIMIT 1
      `,
    )
    .bind(
      tenantId,
      ownerType,
      ownerId,
      addressType,
    )
    .first<AddressRow>();

  return row ? mapAddressRow(row) : null;
}

async clearDefault(
  tenantId: string,
  ownerType: string,
  ownerId: string,
  addressType: string,
): Promise<void> {
  await this.db
    .prepare(
      `
      UPDATE addresses
      SET
        is_default = 0,
        updated_at = CURRENT_TIMESTAMP
      WHERE tenant_id = ?
        AND owner_type = ?
        AND owner_id = ?
        AND address_type = ?
      `,
    )
    .bind(
      tenantId,
      ownerType,
      ownerId,
      addressType,
    )
    .run();
}


}

