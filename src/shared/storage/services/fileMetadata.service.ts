import type {
  FileStorageInput,
  FileStorageRow,
} from "../types";

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const valueText = text(value);
  return valueText ? valueText : null;
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;

  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function validateInput(input: FileStorageInput): void {
  if (!text(input.associationId)) {
    throw new Error("Association is required.");
  }

  if (!text(input.provider)) {
    throw new Error("Storage provider is required.");
  }

  if (!text(input.moduleName)) {
    throw new Error("Module name is required.");
  }

  if (!text(input.entityType)) {
    throw new Error("Entity type is required.");
  }

  if (!text(input.entityId)) {
    throw new Error("Entity id is required.");
  }

  if (!text(input.storageKey)) {
    throw new Error("Storage key is required.");
  }

  if (!text(input.originalFileName)) {
    throw new Error("Original file name is required.");
  }
}

export class FileMetadataService {
  constructor(private readonly db: D1Database) {}

  async listByEntity(
    associationId: string,
    moduleName: string,
    entityType: string,
    entityId: string
  ) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM file_storage
        WHERE association_id = ?
          AND module_name = ?
          AND entity_type = ?
          AND entity_id = ?
          AND is_deleted = 0
        ORDER BY uploaded_at DESC
        `
      )
      .bind(associationId, moduleName, entityType, entityId)
      .all<FileStorageRow>();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM file_storage
        WHERE association_id = ?
          AND id = ?
          AND is_deleted = 0
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first<FileStorageRow>();
  }

  async create(input: FileStorageInput) {
    validateInput(input);

    const id = `file_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO file_storage (
          id,
          association_id,
          provider,
          module_name,
          entity_type,
          entity_id,
          storage_key,
          original_file_name,
          mime_type,
          file_size,
          checksum,
          uploaded_by,
          uploaded_at,
          is_deleted,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
        `
      )
      .bind(
        id,
        input.associationId,
        input.provider,
        text(input.moduleName).toUpperCase(),
        text(input.entityType).toUpperCase(),
        input.entityId,
        input.storageKey,
        input.originalFileName,
        nullableText(input.mimeType),
        numberOrNull(input.fileSize),
        nullableText(input.checksum),
        nullableText(input.uploadedBy),
        timestamp,
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(input.associationId, id);
  }

  async softDelete(
    associationId: string,
    id: string,
  ) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("File not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE file_storage
        SET
          is_deleted = 1,
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(nowIso(), associationId, id)
      .run();

    return { success: true };
  }
}