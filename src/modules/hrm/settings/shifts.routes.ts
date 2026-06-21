import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

function makeCode(name: string) {
  return String(name || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

async function getSessions(db: D1Database, associationId: string, shiftId: string) {
  const rows = await db
    .prepare(`
      SELECT *
      FROM hr_shift_sessions
      WHERE association_id = ?
      AND shift_id = ?
      ORDER BY session_number ASC
    `)
    .bind(associationId, shiftId)
    .all();

  return rows.results || [];
}

async function replaceSessions(
  db: D1Database,
  associationId: string,
  shiftId: string,
  sessions: any[]
) {
  await db
    .prepare(`
      DELETE FROM hr_shift_sessions
      WHERE association_id = ?
      AND shift_id = ?
    `)
    .bind(associationId, shiftId)
    .run();

  const validSessions = Array.isArray(sessions) && sessions.length > 0
    ? sessions
    : [];

  for (let index = 0; index < validSessions.length; index++) {
    const session = validSessions[index];

    if (!session.start_time || !session.end_time) continue;

    await db
      .prepare(`
        INSERT INTO hr_shift_sessions (
          id,
          association_id,
          shift_id,
          session_number,
          session_name,
          start_time,
          end_time,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)
      .bind(
        crypto.randomUUID(),
        associationId,
        shiftId,
        Number(session.session_number || index + 1),
        session.session_name || `Session ${index + 1}`,
        session.start_time,
        session.end_time,
        session.is_active === 0 ? 0 : 1
      )
      .run();
  }
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const rows = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_shifts
      WHERE association_id = ?
      ORDER BY sort_order, shift_name
    `)
    .bind(associationId)
    .all();

  const shifts = [];

  for (const row of (rows.results || []) as any[]) {
    shifts.push({
      ...row,
      sessions: await getSessions(c.env.DB, associationId, row.id),
    });
  }

  return c.json({ success: true, data: shifts });
});

app.get("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  const row = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_shifts
      WHERE id = ?
      AND association_id = ?
      LIMIT 1
    `)
    .bind(id, associationId)
    .first<any>();

  if (!row) {
    return c.json(
      { success: false, error: { message: "Shift not found" } },
      404
    );
  }

  return c.json({
    success: true,
    data: {
      ...row,
      sessions: await getSessions(c.env.DB, associationId, id),
    },
  });
});

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  if (!body.shift_name) {
    return c.json(
      { success: false, error: { message: "Shift name is required" } },
      400
    );
  }

  const id = crypto.randomUUID();

  const sessions =
    Array.isArray(body.sessions) && body.sessions.length > 0
      ? body.sessions
      : [
          {
            session_number: 1,
            session_name: "Main Session",
            start_time: body.start_time,
            end_time: body.end_time,
            is_active: 1,
          },
        ];

  const firstSession = sessions[0];

  await c.env.DB
    .prepare(`
      INSERT INTO hr_shifts (
        id,
        association_id,
        shift_code,
        shift_name,
        shift_type,
        start_time,
        end_time,
        grace_minutes,
        half_day_after_minutes,
        full_day_minutes,
        is_night_shift,
        is_active,
        sort_order,
        created_at,
        updated_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
    `)
    .bind(
      id,
      associationId,
      body.shift_code || makeCode(body.shift_name),
      body.shift_name,
      body.shift_type || (body.is_night_shift === 1 ? "NIGHT" : "STANDARD"),
      firstSession?.start_time || body.start_time,
      sessions[sessions.length - 1]?.end_time || body.end_time,
      Number(body.grace_minutes || 0),
      Number(body.half_day_after_minutes || 240),
      Number(body.full_day_minutes || 480),
      body.is_night_shift === 1 || body.shift_type === "NIGHT" ? 1 : 0,
      body.is_active === 0 ? 0 : 1,
      Number(body.sort_order || 0)
    )
    .run();

  await replaceSessions(c.env.DB, associationId, id, sessions);

  return c.json({ success: true, data: { id } });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const sessions =
    Array.isArray(body.sessions) && body.sessions.length > 0
      ? body.sessions
      : [
          {
            session_number: 1,
            session_name: "Main Session",
            start_time: body.start_time,
            end_time: body.end_time,
            is_active: 1,
          },
        ];

  const firstSession = sessions[0];

  await c.env.DB
    .prepare(`
      UPDATE hr_shifts
      SET
        shift_code = ?,
        shift_name = ?,
        shift_type = ?,
        start_time = ?,
        end_time = ?,
        grace_minutes = ?,
        half_day_after_minutes = ?,
        full_day_minutes = ?,
        is_night_shift = ?,
        sort_order = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.shift_code || makeCode(body.shift_name),
      body.shift_name,
      body.shift_type || (body.is_night_shift === 1 ? "NIGHT" : "STANDARD"),
      firstSession?.start_time || body.start_time,
      sessions[sessions.length - 1]?.end_time || body.end_time,
      Number(body.grace_minutes || 0),
      Number(body.half_day_after_minutes || 240),
      Number(body.full_day_minutes || 480),
      body.is_night_shift === 1 || body.shift_type === "NIGHT" ? 1 : 0,
      Number(body.sort_order || 0),
      id,
      associationId
    )
    .run();

  await replaceSessions(c.env.DB, associationId, id, sessions);

  return c.json({ success: true, data: { id } });
});

app.patch("/:id/status", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const active = body.is_active === true || body.is_active === 1 ? 1 : 0;

  await c.env.DB
    .prepare(`
      UPDATE hr_shifts
      SET is_active = ?, updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(active, id, associationId)
    .run();

  return c.json({ success: true, data: { id, is_active: active } });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(`
      DELETE FROM hr_shift_sessions
      WHERE shift_id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  await c.env.DB
    .prepare(`
      DELETE FROM hr_shifts
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  return c.json({ success: true, data: { id } });
});

export default app;