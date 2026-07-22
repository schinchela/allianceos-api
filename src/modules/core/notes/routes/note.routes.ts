import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../../shared/http";

import type {
  CoreOwnerType,
  NoteStatus,
  NoteVisibility,
} from "../entities/note.entity";
import { NoteRepository } from "../repository/note.repository";
import { NoteService } from "../services/note.service";

type Bindings = {
  DB: D1Database;
};

export const noteRoutes = new Hono<{
  Bindings: Bindings;
}>();

function getTenantId(c: any): string {
  return c.req.header("x-tenant-id") || "default_tenant";
}

function getUserId(c: any): string | null {
  return c.req.header("x-user-id") || null;
}

function createService(c: any) {
  return new NoteService(
    new NoteRepository(c.env.DB),
  );
}

noteRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ownerType = c.req.query("ownerType") as CoreOwnerType;
      const ownerId = c.req.query("ownerId");

      if (!ownerType || !ownerId) {
        throw new Error("ownerType and ownerId are required.");
      }

      const notes = await createService(c).list(
        getTenantId(c),
        ownerType,
        ownerId,
      );

      return ok(c, { notes });
    }),
);

noteRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const note = await createService(c).getById(
        getTenantId(c),
        c.req.param("id"),
      );

      return ok(c, { note });
    }),
);

noteRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const note = await createService(c).create({
        tenantId: getTenantId(c),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        noteTitle: body.noteTitle ?? null,
        noteBody: body.noteBody,
        noteType: body.noteType ?? "GENERAL",
        visibility: (body.visibility ?? "INTERNAL") as NoteVisibility,
        pinned: Boolean(body.pinned),
        createdBy: getUserId(c),
      });

      return ok(c, { note });
    }),
);

noteRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const body = await c.req.json<any>();

      const note = await createService(c).update({
        tenantId: getTenantId(c),
        id: c.req.param("id"),
        ownerType: body.ownerType as CoreOwnerType,
        ownerId: body.ownerId,
        noteTitle: body.noteTitle ?? null,
        noteBody: body.noteBody,
        noteType: body.noteType ?? "GENERAL",
        visibility: (body.visibility ?? "INTERNAL") as NoteVisibility,
        pinned: Boolean(body.pinned),
        status: (body.status ?? "ACTIVE") as NoteStatus,
        updatedBy: getUserId(c),
      });

      return ok(c, { note });
    }),
);

noteRoutes.delete(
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