import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../../shared/http";

import type {
  CoreOwnerType,
  TimelineStatus,
} from "../entities/timeline.entity";
import { TimelineRepository } from "../repository/timeline.repository";
import { TimelineService } from "../services/timeline.service";

type Bindings = {
  DB: D1Database;
};

export const timelineRoutes = new Hono<{
  Bindings: Bindings;
}>();

function getTenantId(c: any): string {
  return c.req.header("x-tenant-id") || "default_tenant";
}

function getUserId(c: any): string | null {
  return c.req.header("x-user-id") || null;
}

function createService(c: any) {
  return new TimelineService(
    new TimelineRepository(c.env.DB),
  );
}

timelineRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ownerType = c.req.query("ownerType") as CoreOwnerType;
      const ownerId = c.req.query("ownerId");

      if (!ownerType || !ownerId) {
        throw new Error("ownerType and ownerId are required.");
      }

      const timeline = await createService(c).list(
        getTenantId(c),
        ownerType,
        ownerId,
      );

      return ok(c, { timeline });
    }),
);

timelineRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const timelineEvent = await createService(c).getById(
        getTenantId(c),
        c.req.param("id"),
      );

      return ok(c, { timelineEvent });
    }),
);

timelineRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const timelineEvent = await createService(c).create({
        tenantId: getTenantId(c),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        eventType: body.eventType,
        eventTitle: body.eventTitle,
        eventDescription: body.eventDescription ?? null,
        eventDate: body.eventDate ?? null,
        referenceType: body.referenceType ?? null,
        referenceId: body.referenceId ?? null,
        createdBy: getUserId(c),
      });

      return ok(c, { timelineEvent });
    }),
);

timelineRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const timelineEvent = await createService(c).update({
        tenantId: getTenantId(c),
        id: c.req.param("id"),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        eventType: body.eventType,
        eventTitle: body.eventTitle,
        eventDescription: body.eventDescription ?? null,
        eventDate: body.eventDate ?? null,
        referenceType: body.referenceType ?? null,
        referenceId: body.referenceId ?? null,
        status: (body.status ?? "ACTIVE") as TimelineStatus,
        updatedBy: getUserId(c),
      });

      return ok(c, { timelineEvent });
    }),
);

timelineRoutes.delete(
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