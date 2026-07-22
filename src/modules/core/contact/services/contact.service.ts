import type { CreateContactDto, UpdateContactDto } from "../dto/contact.dto";
import type { ContactEntity } from "../entities/contact.entity";
import { ContactRepository } from "../repository/contact.repository";

export class ContactService {
  constructor(private readonly repository: ContactRepository) {}

  async list(tenantId: string): Promise<ContactEntity[]> {
    return this.repository.list(tenantId);
  }

  async get(tenantId: string, id: string): Promise<ContactEntity> {
    const contact = await this.repository.findById(tenantId, id);

    if (!contact) {
      throw new Error("Contact not found.");
    }

    return contact;
  }

  async listByOwner(
    tenantId: string,
    ownerType: string,
    ownerId: string,
  ): Promise<ContactEntity[]> {
    return this.repository.findByOwner(tenantId, ownerType, ownerId);
  }

  async create(
    tenantId: string,
    createdBy: string | null,
    dto: CreateContactDto,
  ): Promise<ContactEntity> {
    const existing = await this.repository.findByCode(
      tenantId,
      dto.contactCode,
    );

    if (existing) {
      throw new Error(`Contact code '${dto.contactCode}' already exists.`);
    }

    if (dto.isPrimary) {
      await this.repository.clearPrimary(
        tenantId,
        dto.ownerType,
        dto.ownerId,
      );
    }

    return this.repository.create(tenantId, createdBy, dto);
  }

  async update(
    tenantId: string,
    id: string,
    updatedBy: string | null,
    dto: UpdateContactDto,
  ): Promise<ContactEntity> {
    const current = await this.get(tenantId, id);

    if (dto.isPrimary) {
      await this.repository.clearPrimary(
        tenantId,
        current.ownerType,
        current.ownerId,
      );
    }

    return this.repository.update(tenantId, id, updatedBy, dto);
  }

  async delete(tenantId: string, id: string): Promise<void> {
    await this.get(tenantId, id);
    await this.repository.delete(tenantId, id);
  }
}