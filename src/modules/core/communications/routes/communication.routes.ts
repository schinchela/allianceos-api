import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../../shared/http";

import type {
  CommunicationDirection,
  CommunicationStatus,
  CommunicationType,
  CoreOwnerType,
} from "../entities/communication.entity";

import { CommunicationRepository } from "../repository/communication.repository";
import { CommunicationService } from "../services/communication.service";

type Bindings = {
  DB: D1Database;
};

export const communicationRoutes = new Hono<{
  Bindings: Bindings;
}>();

function getTenantId(c: any): string {
  return c.req.header("x-tenant-id") || "default_tenant";
}

function getUserId(c: any): string | null {
  return c.req.header("x-user-id") || null;
}

function createService(c: any) {
  return new CommunicationService(
    new CommunicationRepository(c.env.DB),
  );
}

communicationRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ownerType = c.req.query("ownerType") as CoreOwnerType;
      const ownerId = c.req.query("ownerId");

      if (!ownerType || !ownerId) {
        throw new Error("ownerType and ownerId are required.");
      }

      const communications = await createService(c).list(
        getTenantId(c),
        ownerType,
        ownerId,
      );

      return ok(c, {
        communications,
      });
    }),
);

communicationRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const communication = await createService(c).getById(
        getTenantId(c),
        c.req.param("id"),
      );

      return ok(c, {
        communication,
      });
    }),
);

communicationRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const communication = await createService(c).create({
        tenantId: getTenantId(c),

        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,

        communicationType:
          (body.communicationType ?? "EMAIL") as CommunicationType,

        subject: body.subject ?? null,

        direction:
          (body.direction ?? "OUTBOUND") as CommunicationDirection,

        senderName: body.senderName ?? null,
        senderEmail: body.senderEmail ?? null,
        senderPhone: body.senderPhone ?? null,

        recipientName: body.recipientName ?? null,
        recipientEmail: body.recipientEmail ?? null,
        recipientPhone: body.recipientPhone ?? null,

        communicationDate: body.communicationDate ?? null,

        referenceType: body.referenceType ?? null,
        referenceId: body.referenceId ?? null,

        remarks: body.remarks ?? null,

        createdBy: getUserId(c),
      });

      return ok(c, {
        communication,
      });
    }),
);

communicationRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const communication = await createService(c).update({
        tenantId: getTenantId(c),

        id: c.req.param("id"),

        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,

        communicationType:
          (body.communicationType ?? "EMAIL") as CommunicationType,

        subject: body.subject ?? null,

        direction:
          (body.direction ?? "OUTBOUND") as CommunicationDirection,

        senderName: body.senderName ?? null,
        senderEmail: body.senderEmail ?? null,
        senderPhone: body.senderPhone ?? null,

        recipientName: body.recipientName ?? null,
        recipientEmail: body.recipientEmail ?? null,
        recipientPhone: body.recipientPhone ?? null,

        communicationDate: body.communicationDate ?? null,

        referenceType: body.referenceType ?? null,
        referenceId: body.referenceId ?? null,

        remarks: body.remarks ?? null,

        status:
          (body.status ?? "ACTIVE") as CommunicationStatus,

        updatedBy: getUserId(c),
      });

      return ok(c, {
        communication,
      });
    }),
);

communicationRoutes.delete(
  "/:id",
  async (c) =>
    execute(c, async () => {
      await createService(c).archive(
        getTenantId(c),
        c.req.param("id"),
        getUserId(c),
      );

      return ok(c, {
        archived: true,
      });
    }),
);