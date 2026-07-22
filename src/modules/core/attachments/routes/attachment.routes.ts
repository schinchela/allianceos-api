import { Hono } from "hono";

import {
  created,
  execute,
  getRequestContext,
  ok,
} from "../../../../shared/http";

import {
  ValidationError,
} from "../../../shared/http/httpError";

import {
  enumValue,
  optionalString,
  ownerQuery,
  ownerType,
  positiveInteger,
  readJsonObject,
  requiredString,
} from "../../shared/coreRouteValidation";

import {
  R2StorageProvider,
} from "../../storage/providers/R2StorageProvider";

import {
  makeCoreAttachmentStorageKey,
} from "../../storage/storageKey";

import type {
  AttachmentStatus,
  AttachmentStorageProvider,
  CoreOwnerType,
} from "../entities/attachment.entity";

import {
  AttachmentRepository,
} from "../repository/attachment.repository";

import {
  AttachmentService,
} from "../services/attachment.service";

type Bindings = {
  DB: D1Database;
  STORAGE_BUCKET: R2Bucket;
  MAX_UPLOAD_BYTES?: string;
};

const PROVIDERS = [
  "R2",
  "S3",
  "LOCAL",
] as const satisfies readonly AttachmentStorageProvider[];

const STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
] as const satisfies readonly AttachmentStatus[];

const DEFAULT_MAX_UPLOAD_BYTES =
  25 * 1024 * 1024;

export const attachmentRoutes =
  new Hono<{
    Bindings: Bindings;
  }>();

function service(
  db: D1Database,
): AttachmentService {
  return new AttachmentService(
    new AttachmentRepository(db),
  );
}

function storageProvider(
  bucket: R2Bucket,
): R2StorageProvider {
  return new R2StorageProvider(
    bucket,
  );
}

function maxUploadBytes(
  configuredValue: string | undefined,
): number {
  const configured =
    Number(configuredValue);

  if (
    Number.isInteger(configured) &&
    configured > 0
  ) {
    return configured;
  }

  return DEFAULT_MAX_UPLOAD_BYTES;
}

function fileExtension(
  fileName: string,
): string | null {
  const lastDot =
    fileName.lastIndexOf(".");

  if (
    lastDot <= 0 ||
    lastDot ===
      fileName.length - 1
  ) {
    return null;
  }

  return fileName
    .slice(lastDot + 1)
    .trim()
    .toLowerCase()
    .slice(0, 30) || null;
}

async function sha256Hex(
  data: ArrayBuffer,
): Promise<string> {
  const digest =
    await crypto.subtle.digest(
      "SHA-256",
      data,
    );

  return Array.from(
    new Uint8Array(digest),
  )
    .map((byte) =>
      byte
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
}

function safeDownloadName(
  value: string,
): string {
  return value
    .replace(/[\r\n"]/g, "_")
    .trim() || "attachment";
}

attachmentRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const owner =
        ownerQuery(
          c.req.query("ownerType"),
          c.req.query("ownerId"),
        );

      const attachments =
        await service(
          c.env.DB,
        ).list(
          ctx.tenantId,
          owner.ownerType as CoreOwnerType,
          owner.ownerId,
        );

      return ok(c, {
        attachments,
      });
    }),
);

attachmentRoutes.get(
  "/:id/download",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const attachment =
        await service(
          c.env.DB,
        ).getById(
          ctx.tenantId,
          requiredString(
            c.req.param("id"),
            "id",
            "Attachment ID",
            200,
          ),
        );

      const file =
        await storageProvider(
          c.env.STORAGE_BUCKET,
        ).download(
          attachment.storagePath,
        );

      const downloadName =
        safeDownloadName(
          attachment.originalFileName,
        );

      return new Response(
        file,
        {
          headers: {
            "Content-Type":
              attachment.mimeType ||
              "application/octet-stream",

            "Content-Disposition":
              `attachment; filename="${downloadName}"; filename*=UTF-8''${encodeURIComponent(
                attachment.originalFileName,
              )}`,

            "Cache-Control":
              "private, no-store",
          },
        },
      );
    }),
);

attachmentRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const attachment =
        await service(
          c.env.DB,
        ).getById(
          ctx.tenantId,
          requiredString(
            c.req.param("id"),
            "id",
            "Attachment ID",
            200,
          ),
        );

      return ok(c, {
        attachment,
      });
    }),
);

attachmentRoutes.post(
  "/upload",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      let formData: FormData;

      try {
        formData =
          await c.req.formData();
      } catch (error) {
        throw new ValidationError(
          "The request must contain valid multipart form data.",
          {
            code:
              "INVALID_MULTIPART_BODY",
            cause: error,
          },
        );
      }

      const file =
        formData.get("file");

      if (!(file instanceof File)) {
        throw new ValidationError(
          "A file is required.",
          {
            details: {
              field: "file",
            },
          },
        );
      }

      if (file.size <= 0) {
        throw new ValidationError(
          "The uploaded file is empty.",
          {
            details: {
              field: "file",
            },
          },
        );
      }

      const uploadLimit =
        maxUploadBytes(
          c.env.MAX_UPLOAD_BYTES,
        );

      if (file.size > uploadLimit) {
        throw new ValidationError(
          `The uploaded file exceeds the maximum size of ${Math.floor(
            uploadLimit /
              (1024 * 1024),
          )} MB.`,
          {
            code:
              "FILE_TOO_LARGE",
            details: {
              field: "file",
              maximumBytes:
                uploadLimit,
              suppliedBytes:
                file.size,
            },
          },
        );
      }

      const parsedOwnerType =
        ownerType(
          formData.get(
            "ownerType",
          ),
        ) as CoreOwnerType;

      const ownerId =
        requiredString(
          formData.get("ownerId"),
          "ownerId",
          "Owner ID",
          200,
        );

      const displayFileName =
        optionalString(
          formData.get("fileName"),
          "fileName",
          "File name",
          255,
        ) ?? file.name;

      const remarks =
        optionalString(
          formData.get("remarks"),
          "remarks",
          "Remarks",
          1000,
        );

      const fileBuffer =
        await file.arrayBuffer();

      const storagePath =
        makeCoreAttachmentStorageKey({
          tenantId:
            ctx.tenantId,
          ownerType:
            parsedOwnerType,
          ownerId,
          originalFileName:
            file.name,
        });

      const provider =
        storageProvider(
          c.env.STORAGE_BUCKET,
        );

      await provider.upload(
        storagePath,
        fileBuffer,
        file.type ||
          "application/octet-stream",
      );

      try {
        const attachment =
          await service(
            c.env.DB,
          ).create({
            tenantId:
              ctx.tenantId,

            ownerType:
              parsedOwnerType,

            ownerId,

            fileName:
              displayFileName,

            originalFileName:
              file.name,

            mimeType:
              file.type ||
              "application/octet-stream",

            fileExtension:
              fileExtension(
                file.name,
              ),

            fileSize:
              file.size,

            storageProvider:
              "R2",

            storagePath,

            checksum:
              await sha256Hex(
                fileBuffer,
              ),

            versionNumber: 1,
            remarks,
            uploadedBy:
              ctx.userId,
            createdBy:
              ctx.userId,
          });

        return created(c, {
          attachment,
        });
      } catch (error) {
        await provider
          .delete(storagePath)
          .catch(() => undefined);

        throw error;
      }
    }),
);

attachmentRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const body =
        await readJsonObject(
          c.req,
        );

      const attachment =
        await service(
          c.env.DB,
        ).create({
          tenantId:
            ctx.tenantId,

          ownerType:
            ownerType(
              body.ownerType,
            ) as CoreOwnerType,

          ownerId:
            requiredString(
              body.ownerId,
              "ownerId",
              "Owner ID",
              200,
            ),

          fileName:
            requiredString(
              body.fileName,
              "fileName",
              "File name",
              255,
            ),

          originalFileName:
            requiredString(
              body.originalFileName,
              "originalFileName",
              "Original file name",
              255,
            ),

          mimeType:
            requiredString(
              body.mimeType,
              "mimeType",
              "MIME type",
              150,
            ),

          fileExtension:
            optionalString(
              body.fileExtension,
              "fileExtension",
              "File extension",
              30,
            ),

          fileSize:
            positiveInteger(
              body.fileSize,
              "fileSize",
              "File size",
            ),

          storageProvider:
            enumValue(
              body.storageProvider,
              "storageProvider",
              "Storage provider",
              PROVIDERS,
              "R2",
            ),

          storagePath:
            requiredString(
              body.storagePath,
              "storagePath",
              "Storage path",
              1000,
            ),

          checksum:
            optionalString(
              body.checksum,
              "checksum",
              "Checksum",
              200,
            ),

          versionNumber:
            positiveInteger(
              body.versionNumber,
              "versionNumber",
              "Version number",
              1,
            ),

          remarks:
            optionalString(
              body.remarks,
              "remarks",
              "Remarks",
              1000,
            ),

          uploadedBy:
            ctx.userId,

          createdBy:
            ctx.userId,
        });

      return created(c, {
        attachment,
      });
    }),
);

attachmentRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const body =
        await readJsonObject(
          c.req,
        );

      const attachment =
        await service(
          c.env.DB,
        ).update({
          tenantId:
            ctx.tenantId,

          id:
            requiredString(
              c.req.param("id"),
              "id",
              "Attachment ID",
              200,
            ),

          ownerType:
            ownerType(
              body.ownerType,
            ) as CoreOwnerType,

          ownerId:
            requiredString(
              body.ownerId,
              "ownerId",
              "Owner ID",
              200,
            ),

          fileName:
            requiredString(
              body.fileName,
              "fileName",
              "File name",
              255,
            ),

          originalFileName:
            requiredString(
              body.originalFileName,
              "originalFileName",
              "Original file name",
              255,
            ),

          mimeType:
            requiredString(
              body.mimeType,
              "mimeType",
              "MIME type",
              150,
            ),

          fileExtension:
            optionalString(
              body.fileExtension,
              "fileExtension",
              "File extension",
              30,
            ),

          fileSize:
            positiveInteger(
              body.fileSize,
              "fileSize",
              "File size",
            ),

          storageProvider:
            enumValue(
              body.storageProvider,
              "storageProvider",
              "Storage provider",
              PROVIDERS,
              "R2",
            ),

          storagePath:
            requiredString(
              body.storagePath,
              "storagePath",
              "Storage path",
              1000,
            ),

          checksum:
            optionalString(
              body.checksum,
              "checksum",
              "Checksum",
              200,
            ),

          versionNumber:
            positiveInteger(
              body.versionNumber,
              "versionNumber",
              "Version number",
              1,
            ),

          remarks:
            optionalString(
              body.remarks,
              "remarks",
              "Remarks",
              1000,
            ),

          status:
            enumValue(
              body.status,
              "status",
              "Status",
              STATUSES,
              "ACTIVE",
            ),

          updatedBy:
            ctx.userId,
        });

      return ok(c, {
        attachment,
      });
    }),
);

attachmentRoutes.delete(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const id =
        requiredString(
          c.req.param("id"),
          "id",
          "Attachment ID",
          200,
        );

      await service(
        c.env.DB,
      ).archive(
        ctx.tenantId,
        id,
        ctx.userId,
      );

      return ok(c, {
        archived: true,
        id,
      });
    }),
);
