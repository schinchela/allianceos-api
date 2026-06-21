import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const rows = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_attendance_rules
      WHERE association_id = ?
      ORDER BY rule_name
    `)
    .bind(associationId)
    .all();

  return c.json({
    success: true,
    data: rows.results || [],
  });
});

app.get("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  const row = await c.env.DB
    .prepare(`
      SELECT *
      FROM hr_attendance_rules
      WHERE id = ?
      AND association_id = ?
      LIMIT 1
    `)
    .bind(id, associationId)
    .first();

  if (!row) {
    return c.json(
      {
        success: false,
        error: { message: "Attendance rule not found" },
      },
      404
    );
  }

  return c.json({
    success: true,
    data: row,
  });
});

app.post("/", async (c) => {
  const associationId = getAssociationId(c);
  const body = await c.req.json<any>();

  const id = crypto.randomUUID();

  await c.env.DB
    .prepare(`
      INSERT INTO hr_attendance_rules (
        id,
        association_id,
        rule_code,
        rule_name,
        default_shift_id,
        mark_absent_if_no_checkin,
        auto_half_day_enabled,
        auto_late_enabled,
        allow_manual_correction,
        correction_requires_approval,
        weekly_off_days,
        is_active,
        created_at,
        updated_at
      )
      VALUES (
        ?,?,?,?,?,?,?,?,?,?,?,?,
        datetime('now'),
        datetime('now')
      )
    `)
    .bind(
      id,
      associationId,
      body.rule_code,
      body.rule_name,
      body.default_shift_id || null,
      body.mark_absent_if_no_checkin ? 1 : 0,
      body.auto_half_day_enabled ? 1 : 0,
      body.auto_late_enabled ? 1 : 0,
      body.allow_manual_correction ? 1 : 0,
      body.correction_requires_approval ? 1 : 0,
      body.weekly_off_days || "SUNDAY",
      body.is_active ?? 1
    )
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  await c.env.DB
    .prepare(`
      UPDATE hr_attendance_rules
      SET
        rule_code = ?,
        rule_name = ?,
        default_shift_id = ?,
        mark_absent_if_no_checkin = ?,
        auto_half_day_enabled = ?,
        auto_late_enabled = ?,
        allow_manual_correction = ?,
        correction_requires_approval = ?,
        weekly_off_days = ?,
        is_active = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.rule_code,
      body.rule_name,
      body.default_shift_id || null,
      body.mark_absent_if_no_checkin ? 1 : 0,
      body.auto_half_day_enabled ? 1 : 0,
      body.auto_late_enabled ? 1 : 0,
      body.allow_manual_correction ? 1 : 0,
      body.correction_requires_approval ? 1 : 0,
      body.weekly_off_days || "SUNDAY",
      body.is_active ?? 1,
      id,
      associationId
    )
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

app.patch("/:id/status", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  await c.env.DB
    .prepare(`
      UPDATE hr_attendance_rules
      SET
        is_active = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(body.is_active ? 1 : 0, id, associationId)
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

app.delete("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");

  await c.env.DB
    .prepare(`
      DELETE FROM hr_attendance_rules
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(id, associationId)
    .run();

  return c.json({
    success: true,
    data: { id },
  });
});

export default app;