import type { FileStorageProvider } from "./types";
import { FileMetadataService } from "./services/fileMetadata.service";
import type { StorageProvider } from "./providers/StorageProvider";

export type UploadFileInput = {
  associationId: string;
  moduleName: string;
  entityType: string;
  entityId: string;

  originalFileName: string;
  mimeType: string;
  fileSize?: number | null;
  checksum?: string | null;
  uploadedBy?: string | null;

  file: ArrayBuffer;
};

function cleanPart(value: string): string {
  return String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9-_]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
}

function extensionFromName(fileName: string): string {
  const parts = fileName.split(".");
  if (parts.length <= 1) return "";
  return `.${cleanPart(parts.pop() || "")}`;
}

function makeStorageKey(input: UploadFileInput): string {
  const association = cleanPart(input.associationId);
  const moduleName = cleanPart(input.moduleName.toLowerCase());
  const entityType = cleanPart(input.entityType.toLowerCase());
  const entityId = cleanPart(input.entityId);
  const extension = extensionFromName(input.originalFileName);

  return [
    "tenants",
    association,
    moduleName,
    entityType,
    entityId,
    `${crypto.randomUUID()}${extension}`,
  ].join("/");
}

export class FileStorageService {
  constructor(
    private readonly metadataService: FileMetadataService,
    private readonly provider: StorageProvider,
    private readonly providerName: FileStorageProvider
  ) {}

  async upload(input: UploadFileInput) {
    const storageKey = makeStorageKey(input);

    await this.provider.upload(storageKey, input.file, input.mimeType);

    return await this.metadataService.create({
      associationId: input.associationId,
      provider: this.providerName,
      moduleName: input.moduleName,
      entityType: input.entityType,
      entityId: input.entityId,
      storageKey,
      originalFileName: input.originalFileName,
      mimeType: input.mimeType,
      fileSize: input.fileSize ?? input.file.byteLength,
      checksum: input.checksum || null,
      uploadedBy: input.uploadedBy || null,
    });
  }

  async download(associationId: string, fileId: string) {
    const metadata = await this.metadataService.getById(associationId, fileId);

    if (!metadata) {
      throw new Error("File metadata not found.");
    }

    const file = await this.provider.download(metadata.storage_key);

    return {
      metadata,
      file,
    };
  }

  async delete(associationId: string, fileId: string) {
    const metadata = await this.metadataService.getById(associationId, fileId);

    if (!metadata) {
      throw new Error("File metadata not found.");
    }

    await this.provider.delete(metadata.storage_key);
    await this.metadataService.softDelete(associationId, fileId);

    return { success: true };
  }

  async listByEntity(
    associationId: string,
    moduleName: string,
    entityType: string,
    entityId: string
  ) {
    return await this.metadataService.listByEntity(
      associationId,
      moduleName,
      entityType,
      entityId
    );
  }
}