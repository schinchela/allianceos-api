import type { CreateAddressDto, UpdateAddressDto } from "../dto/address.dto";
import type { AddressEntity } from "../entities/address.entity";
import { AddressRepository } from "../repository/address.repository";

export class AddressService {
  constructor(
    private readonly repository: AddressRepository,
  ) {}

  async list(
    tenantId: string,
  ): Promise<AddressEntity[]> {
    return this.repository.list(tenantId);
  }

  async get(
    tenantId: string,
    id: string,
  ): Promise<AddressEntity> {
    const address = await this.repository.findById(
      tenantId,
      id,
    );

    if (!address) {
      throw new Error("Address not found.");
    }

    return address;
  }

  async create(
    tenantId: string,
    createdBy: string | null,
    dto: CreateAddressDto,
  ): Promise<AddressEntity> {
    //
    // Business Rule #1
    //
    // One default address per
    // owner + address type.
    //
    if (dto.isDefault) {
      await this.repository.clearDefault(
        tenantId,
        dto.ownerType,
        dto.ownerId,
        dto.addressType,
      );
    }

    return this.repository.create(
      tenantId,
      createdBy,
      dto,
    );
  }

  async update(
    tenantId: string,
    id: string,
    updatedBy: string | null,
    dto: UpdateAddressDto,
  ): Promise<AddressEntity> {
    const current = await this.get(
      tenantId,
      id,
    );

    //
    // Business Rule #1
    //
    if (dto.isDefault) {
      await this.repository.clearDefault(
        tenantId,
        current.ownerType,
        current.ownerId,
        dto.addressType ?? current.addressType,
      );
    }

    return this.repository.update(
      tenantId,
      id,
      updatedBy,
      dto,
    );
  }

  async delete(
    tenantId: string,
    id: string,
  ): Promise<void> {
    await this.get(
      tenantId,
      id,
    );

    await this.repository.delete(
      tenantId,
      id,
    );
  }

  async listByOwner(
    tenantId: string,
    ownerType: string,
    ownerId: string,
  ): Promise<AddressEntity[]> {
    return this.repository.findByOwner(
      tenantId,
      ownerType,
      ownerId,
    );
  }

  async getDefault(
    tenantId: string,
    ownerType: string,
    ownerId: string,
    addressType: string,
  ): Promise<AddressEntity | null> {
    return this.repository.findDefault(
      tenantId,
      ownerType,
      ownerId,
      addressType,
    );
  }
}