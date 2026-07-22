import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../../shared/http";

import type {
  CoreOwnerType,
  TaxRegistrationStatus,
} from "../entities/taxRegistration.entity";
import { TaxRegistrationRepository } from "../repository/taxRegistration.repository";
import { TaxRegistrationService } from "../services/taxRegistration.service";

type Bindings = {
  DB: D1Database;
};

export const taxRegistrationRoutes = new Hono<{
  Bindings: Bindings;
}>();

function getTenantId(c: any): string {
  return c.req.header("x-tenant-id") || "default_tenant";
}

function getUserId(c: any): string | null {
  return c.req.header("x-user-id") || null;
}

function createService(c: any) {
  return new TaxRegistrationService(
    new TaxRegistrationRepository(c.env.DB),
  );
}

taxRegistrationRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ownerType = c.req.query("ownerType") as CoreOwnerType;
      const ownerId = c.req.query("ownerId");

      if (!ownerType || !ownerId) {
        throw new Error("ownerType and ownerId are required.");
      }

      const taxRegistrations = await createService(c).list(
        getTenantId(c),
        ownerType,
        ownerId,
      );

      return ok(c, { taxRegistrations });
    }),
);

taxRegistrationRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const taxRegistration = await createService(c).getById(
        getTenantId(c),
        c.req.param("id"),
      );

      return ok(c, { taxRegistration });
    }),
);

taxRegistrationRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const taxRegistration = await createService(c).create({
        tenantId: getTenantId(c),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        registrationType: body.registrationType,
        registrationNumber: body.registrationNumber,
        registrationName: body.registrationName ?? null,
        issuingAuthority: body.issuingAuthority ?? null,
        countryCode: body.countryCode ?? "IN",
        issueDate: body.issueDate ?? null,
        validFrom: body.validFrom ?? null,
        validTo: body.validTo ?? null,
        isDefault: Boolean(body.isDefault),
        isVerified: Boolean(body.isVerified),
        remarks: body.remarks ?? null,
        createdBy: getUserId(c),
      });

      return ok(c, { taxRegistration });
    }),
);

taxRegistrationRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const taxRegistration = await createService(c).update({
        tenantId: getTenantId(c),
        id: c.req.param("id"),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        registrationType: body.registrationType,
        registrationNumber: body.registrationNumber,
        registrationName: body.registrationName ?? null,
        issuingAuthority: body.issuingAuthority ?? null,
        countryCode: body.countryCode ?? "IN",
        issueDate: body.issueDate ?? null,
        validFrom: body.validFrom ?? null,
        validTo: body.validTo ?? null,
        isDefault: Boolean(body.isDefault),
        isVerified: Boolean(body.isVerified),
        remarks: body.remarks ?? null,
        status: (body.status ?? "ACTIVE") as TaxRegistrationStatus,
        updatedBy: getUserId(c),
      });

      return ok(c, { taxRegistration });
    }),
);

taxRegistrationRoutes.delete(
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