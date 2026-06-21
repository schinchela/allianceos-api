import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";
import { createTimelineEntry } from "../../shared/services/timeline.service";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const memberNotesRoutes = new Hono<{ Bindings: Bindings }>();

memberNotesRoutes.get(
  "/company/:companyId",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const companyId = c.req.param("companyId");

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM member_notes
        WHERE organization_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(companyId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

memberNotesRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const body = await c.req.json<any>();
    const userId = c.get("userId") || null;

    if (!body.organization_id || !body.note_text) {
      return c.json(fail("Member and note text are required"), 400);
    }

    const id = `note_${crypto.randomUUID()}`;

    await c.env.DB
      .prepare(
        `
        INSERT INTO member_notes (
          id,
          organization_id,
          note_type,
          note_text,
          is_private,
          created_by,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        body.organization_id,
        body.note_type || "GENERAL",
        body.note_text,
        Number(body.is_private || 0),
        userId
      )
      .run();

    await createTimelineEntry(c.env.DB, {
      organizationId: body.organization_id,
      eventType: "NOTE_ADDED",
      eventTitle: "Note added",
      eventDescription: body.note_text,
      sourceModule: "membership.notes",
      sourceRecordId: id,
      createdBy: userId,
    });

    return c.json(ok({ id }), 201);
  }
);

memberNotesRoutes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const body = await c.req.json<any>();
    const userId = c.get("userId") || null;

    const existing = await c.env.DB
      .prepare(
        `
        SELECT organization_id
        FROM member_notes
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(id)
      .first();

    await c.env.DB
      .prepare(
        `
        UPDATE member_notes
        SET
          note_type = ?,
          note_text = ?,
          is_private = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
      .bind(
        body.note_type || "GENERAL",
        body.note_text,
        Number(body.is_private || 0),
        id
      )
      .run();

    if (existing) {
      await createTimelineEntry(c.env.DB, {
        organizationId: (existing as any).organization_id,
        eventType: "NOTE_UPDATED",
        eventTitle: "Note updated",
        eventDescription: body.note_text,
        sourceModule: "membership.notes",
        sourceRecordId: id,
        createdBy: userId,
      });
    }

    return c.json(ok({ id }));
  }
);

memberNotesRoutes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const id = c.req.param("id");
    const userId = c.get("userId") || null;

    const existing = await c.env.DB
      .prepare(
        `
        SELECT organization_id, note_text
        FROM member_notes
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(id)
      .first();

    await c.env.DB
      .prepare(
        `
        DELETE FROM member_notes
        WHERE id = ?
        `
      )
      .bind(id)
      .run();

    if (existing) {
      await createTimelineEntry(c.env.DB, {
        organizationId: (existing as any).organization_id,
        eventType: "NOTE_DELETED",
        eventTitle: "Note deleted",
        eventDescription: (existing as any).note_text,
        sourceModule: "membership.notes",
        sourceRecordId: id,
        createdBy: userId,
      });
    }

    return c.json(ok({ id }));
  }
);

export default memberNotesRoutes;