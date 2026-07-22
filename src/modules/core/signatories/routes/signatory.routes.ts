import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../../shared/http";

import type {
  CoreOwnerType,
  SignatoryDocumentScope,
  SignatoryStatus,
} from "../entities/signatory.entity";
import { SignatoryRepository } from "../repository/signatory.repository";
import { SignatoryService } from "../services/signatory.service";

type Bindings = {
  DB: D1Database;
};

export const signatoryRoutes = new Hono<{
  Bindings: Bindings;
}>();

function getTenantId(c: any): string {
  return c.req.header("x-tenant-id") || "default_tenant";
}

function getUserId(c: any): string | null {
  return c.req.header("x-user-id") || null;
}

function createService(c: any) {
  return new SignatoryService(
    new SignatoryRepository(c.env.DB),
  );
}

signatoryRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ownerType = c.req.query("ownerType") as CoreOwnerType;
      const ownerId = c.req.query("ownerId");

      if (!ownerType || !ownerId) {
        throw new Error("ownerType and ownerId are required.");
      }

      const signatories = await createService(c).list(
        getTenantId(c),
        ownerType,
        ownerId,
      );

      return ok(c, { signatories });
    }),
);

signatoryRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const signatory = await createService(c).getById(
        getTenantId(c),
        c.req.param("id"),
      );

      return ok(c, { signatory });
    }),
);

signatoryRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const signatory = await createService(c).create({
        tenantId: getTenantId(c),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        signatoryName: body.signatoryName,
        designation: body.designation ?? null,
        department: body.department ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        documentScope: (body.documentScope ?? "ALL") as SignatoryDocumentScope,
        signatureFileId: body.signatureFileId ?? null,
        sealFileId: body.sealFileId ?? null,
        isDefault: Boolean(body.isDefault),
        validFrom: body.validFrom ?? null,
        validTo: body.validTo ?? null,
        remarks: body.remarks ?? null,
        createdBy: getUserId(c),
      });

      return ok(c, { signatory });
    }),
);

signatoryRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const signatory = await createService(c).update({
        tenantId: getTenantId(c),
        id: c.req.param("id"),
        signatoryName: body.signatoryName,
        designation: body.designation ?? null,
        department: body.department ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        documentScope: (body.documentScope ?? "ALL") as SignatoryDocumentScope,
        signatureFileId: body.signatureFileId ?? null,
        sealFileId: body.sealFileId ?? null,
        isDefault: Boolean(body.isDefault),
        validFrom: body.validFrom ?? null,
        validTo: body.validTo ?? null,
        remarks: body.remarks ?? null,
        status: (body.status ?? "ACTIVE") as SignatoryStatus,
        updatedBy: getUserId(c),
      });

      return ok(c, { signatory });
    }),
);

signatoryRoutes.delete(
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