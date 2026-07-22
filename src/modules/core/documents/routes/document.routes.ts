import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../../shared/http";

import type {
  CoreDocumentStatus,
  CoreOwnerType,
} from "../entities/document.entity";
import { CoreDocumentRepository } from "../repository/document.repository";
import { CoreDocumentService } from "../services/document.service";

type Bindings = {
  DB: D1Database;
};

export const coreDocumentRoutes = new Hono<{
  Bindings: Bindings;
}>();

function getTenantId(c: any): string {
  return c.req.header("x-tenant-id") || "default_tenant";
}

function getUserId(c: any): string | null {
  return c.req.header("x-user-id") || null;
}

function createService(c: any) {
  return new CoreDocumentService(
    new CoreDocumentRepository(c.env.DB),
  );
}

coreDocumentRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ownerType = c.req.query("ownerType") as CoreOwnerType;
      const ownerId = c.req.query("ownerId");

      if (!ownerType || !ownerId) {
        throw new Error("ownerType and ownerId are required.");
      }

      const documents = await createService(c).list(
        getTenantId(c),
        ownerType,
        ownerId,
      );

      return ok(c, { documents });
    }),
);

coreDocumentRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const document = await createService(c).getById(
        getTenantId(c),
        c.req.param("id"),
      );

      return ok(c, { document });
    }),
);

coreDocumentRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const document = await createService(c).create({
        tenantId: getTenantId(c),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        documentType: body.documentType,
        documentName: body.documentName,
        documentNumber: body.documentNumber ?? null,
        issuingAuthority: body.issuingAuthority ?? null,
        issueDate: body.issueDate ?? null,
        expiryDate: body.expiryDate ?? null,
        attachmentId: body.attachmentId ?? null,
        isRequired: Boolean(body.isRequired),
        isVerified: Boolean(body.isVerified),
        remarks: body.remarks ?? null,
        createdBy: getUserId(c),
      });

      return ok(c, { document });
    }),
);

coreDocumentRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const document = await createService(c).update({
        tenantId: getTenantId(c),
        id: c.req.param("id"),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        documentType: body.documentType,
        documentName: body.documentName,
        documentNumber: body.documentNumber ?? null,
        issuingAuthority: body.issuingAuthority ?? null,
        issueDate: body.issueDate ?? null,
        expiryDate: body.expiryDate ?? null,
        attachmentId: body.attachmentId ?? null,
        isRequired: Boolean(body.isRequired),
        isVerified: Boolean(body.isVerified),
        remarks: body.remarks ?? null,
        status: (body.status ?? "ACTIVE") as CoreDocumentStatus,
        updatedBy: getUserId(c),
      });

      return ok(c, { document });
    }),
);

coreDocumentRoutes.delete(
  "/:id",
  async (c) =>
    execute(c, async () => {
      await createService(c).archive(
        getTenantId(c),
        c.req.param("id"),
        getUserId(c),
      );

      return ok(c, { archived: true });
    }),
);