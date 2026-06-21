import { Hono } from "hono";
import { FileMetadataService } from "../services/fileMetadata.service";
import { FileStorageService } from "../FileStorageService";
import { R2StorageProvider } from "../providers/R2StorageProvider";

type AppBindings = {
  DB: D1Database;
  STORAGE_BUCKET: R2Bucket;
};

type AppVariables = {
  tenantId?: string;
  userId?: string;
};

const fileStorageRoutes = new Hono<{
  Bindings: AppBindings;
  Variables: AppVariables;
}>();

function getAssociationId(c: any): string {
  const associationId =
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    c.req.query("tenantId");

  if (!associationId) {
    throw new Error("Association context is required.");
  }

  return associationId;
}

function getActorId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

function getFileStorageService(c: any) {
  const metadataService = new FileMetadataService(c.env.DB);
  const provider = new R2StorageProvider(c.env.STORAGE_BUCKET);

  return new FileStorageService(metadataService, provider, "R2");
}

fileStorageRoutes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const moduleName = c.req.query("moduleName");
    const entityType = c.req.query("entityType");
    const entityId = c.req.query("entityId");

    if (!moduleName || !entityType || !entityId) {
      throw new Error("moduleName, entityType and entityId are required.");
    }

    const service = getFileStorageService(c);
    const data = await service.listByEntity(
      associationId,
      moduleName,
      entityType,
      entityId
    );

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to load files.",
      },
      400
    );
  }
});

fileStorageRoutes.post("/upload", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const actorId = getActorId(c);

    const formData = await c.req.formData();

    const file = formData.get("file");
    const moduleName = String(formData.get("moduleName") || "");
    const entityType = String(formData.get("entityType") || "");
    const entityId = String(formData.get("entityId") || "");

    if (!(file instanceof File)) {
      throw new Error("File is required.");
    }

    if (!moduleName || !entityType || !entityId) {
      throw new Error("moduleName, entityType and entityId are required.");
    }

    const arrayBuffer = await file.arrayBuffer();

    const service = getFileStorageService(c);
    const data = await service.upload({
      associationId,
      moduleName,
      entityType,
      entityId,
      originalFileName: file.name,
      mimeType: file.type || "application/octet-stream",
      fileSize: file.size,
      uploadedBy: actorId,
      file: arrayBuffer,
    });

    return c.json({
      success: true,
      data,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to upload file.",
      },
      400
    );
  }
});

fileStorageRoutes.get("/:id/download", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = getFileStorageService(c);
    const result = await service.download(associationId, id);

    const contentType =
      result.metadata.mime_type || "application/octet-stream";

    return new Response(result.file, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${result.metadata.original_file_name}"`,
      },
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to download file.",
      },
      400
    );
  }
});

fileStorageRoutes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id");

    const service = getFileStorageService(c);
    await service.delete(associationId, id);

    return c.json({
      success: true,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: error.message || "Failed to delete file.",
      },
      400
    );
  }
});

export default fileStorageRoutes;