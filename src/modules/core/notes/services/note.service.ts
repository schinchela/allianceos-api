import { randomUUID } from "node:crypto";

import type {
  CoreOwnerType,
  NoteEntity,
  NoteStatus,
  NoteVisibility,
} from "../entities/note.entity";

import {
  NoteRepository,
  type CreateNoteRecord,
  type UpdateNoteRecord,
} from "../repository/note.repository";

export interface CreateNoteInput {
  tenantId: string;
  ownerType: CoreOwnerType;
  ownerId: string;
  noteTitle?: string | null;
  noteBody: string;
  noteType?: string;
  visibility?: NoteVisibility;
  pinned?: boolean;
  createdBy?: string | null;
}

export interface UpdateNoteInput extends CreateNoteInput {
  id: string;
  status?: NoteStatus;
  updatedBy?: string | null;
}

export class NoteService {
  constructor(private readonly repository: NoteRepository) {}

  async list(
    tenantId: string,
    ownerType: CoreOwnerType,
    ownerId: string,
  ): Promise<NoteEntity[]> {
    return this.repository.list(tenantId, ownerType, ownerId);
  }

  async getById(tenantId: string, id: string): Promise<NoteEntity> {
    const note = await this.repository.findById(tenantId, id);

    if (!note) {
      throw new Error("Note not found.");
    }

    return note;
  }

  async create(input: CreateNoteInput): Promise<NoteEntity> {
    const record: CreateNoteRecord = {
      id: randomUUID(),
      tenantId: input.tenantId,
      ownerType: input.ownerType,
      ownerId: input.ownerId,
      noteTitle: input.noteTitle ?? null,
      noteBody: input.noteBody.trim(),
      noteType: (input.noteType ?? "GENERAL").trim().toUpperCase(),
      visibility: input.visibility ?? "INTERNAL",
      pinned: input.pinned ?? false,
      createdBy: input.createdBy ?? null,
    };

    await this.repository.create(record);

    return this.getById(input.tenantId, record.id);
  }

  async update(input: UpdateNoteInput): Promise<NoteEntity> {
    const existing = await this.getById(input.tenantId, input.id);

    const record: UpdateNoteRecord = {
      id: input.id,
      tenantId: input.tenantId,
      ownerType: existing.ownerType,
      ownerId: existing.ownerId,
      noteTitle: input.noteTitle ?? null,
      noteBody: input.noteBody.trim(),
      noteType: (input.noteType ?? "GENERAL").trim().toUpperCase(),
      visibility: input.visibility ?? "INTERNAL",
      pinned: input.pinned ?? false,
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