import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

function makeEmployeeNumber(count: number) {
  return `EMP-${String(count + 1).padStart(4, "0")}`;
}

app.get("/", async (c) => {
  const associationId = getAssociationId(c);

  const rows = await c.env.DB
    .prepare(`
      SELECT
        e.*,
        d.department_name,
        g.designation_name,
        t.type_name AS employment_type_name,
        m.display_name AS manager_name
      FROM hr_employees e
      LEFT JOIN hr_departments d ON d.id = e.department_id
      LEFT JOIN hr_designations g ON g.id = e.designation_id
      LEFT JOIN hr_employment_types t ON t.id = e.employment_type_id
      LEFT JOIN hr_employees m ON m.id = e.manager_id
      WHERE e.association_id = ?
      ORDER BY e.display_name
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
      SELECT
        e.*,
        d.department_name,
        g.designation_name,
        t.type_name AS employment_type_name,
        m.display_name AS manager_name
      FROM hr_employees e
      LEFT JOIN hr_departments d ON d.id = e.department_id
      LEFT JOIN hr_designations g ON g.id = e.designation_id
      LEFT JOIN hr_employment_types t ON t.id = e.employment_type_id
      LEFT JOIN hr_employees m ON m.id = e.manager_id
      WHERE e.id = ?
      AND e.association_id = ?
      LIMIT 1
    `)
    .bind(id, associationId)
    .first();

  if (!row) {
    return c.json(
      { success: false, error: { message: "Employee not found" } },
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

  if (!body.first_name) {
    return c.json(
      { success: false, error: { message: "First name is required" } },
      400
    );
  }

  const countRow = await c.env.DB
    .prepare(`
      SELECT COUNT(*) AS total
      FROM hr_employees
      WHERE association_id = ?
    `)
    .bind(associationId)
    .first<any>();

  const id = crypto.randomUUID();

  const employeeNumber =
    body.employee_number || makeEmployeeNumber(Number(countRow?.total || 0));

  const displayName =
    body.display_name ||
    [body.first_name, body.last_name].filter(Boolean).join(" ");

  await c.env.DB
    .prepare(`
      INSERT INTO hr_employees (
        id,
        association_id,
        employee_number,
        first_name,
        last_name,
        display_name,
        email,
        phone,
        department_id,
        designation_id,
        employment_type_id,
        manager_id,
        joining_date,
        confirmation_date,
        status,
        date_of_birth,
        gender,
        blood_group,
        address_line1,
        address_line2,
        city,
        state,
        postal_code,
        country,
        emergency_contact_name,
        emergency_contact_phone,
        created_at,
        updated_at
      )
      VALUES (
        ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,
        datetime('now'),
        datetime('now')
      )
    `)
    .bind(
      id,
      associationId,
      employeeNumber,
      body.first_name,
      body.last_name || null,
      displayName,
      body.email || null,
      body.phone || null,
      body.department_id || null,
      body.designation_id || null,
      body.employment_type_id || null,
      body.manager_id || null,
      body.joining_date || null,
      body.confirmation_date || null,
      body.status || "ACTIVE",
      body.date_of_birth || null,
      body.gender || null,
      body.blood_group || null,
      body.address_line1 || null,
      body.address_line2 || null,
      body.city || null,
      body.state || null,
      body.postal_code || null,
      body.country || "India",
      body.emergency_contact_name || null,
      body.emergency_contact_phone || null
    )
    .run();

  return c.json({
    success: true,
    data: { id, employee_number: employeeNumber },
  });
});

app.put("/:id", async (c) => {
  const associationId = getAssociationId(c);
  const id = c.req.param("id");
  const body = await c.req.json<any>();

  const displayName = [body.first_name, body.last_name]
    .filter(Boolean)
    .join(" ");

  await c.env.DB
    .prepare(`
      UPDATE hr_employees
      SET
        employee_number = ?,
        first_name = ?,
        last_name = ?,
        display_name = ?,
        email = ?,
        phone = ?,
        department_id = ?,
        designation_id = ?,
        employment_type_id = ?,
        manager_id = ?,
        joining_date = ?,
        confirmation_date = ?,
        status = ?,
        date_of_birth = ?,
        gender = ?,
        blood_group = ?,
        address_line1 = ?,
        address_line2 = ?,
        city = ?,
        state = ?,
        postal_code = ?,
        country = ?,
        emergency_contact_name = ?,
        emergency_contact_phone = ?,
        updated_at = datetime('now')
      WHERE id = ?
      AND association_id = ?
    `)
    .bind(
      body.employee_number,
      body.first_name,
      body.last_name || null,
      displayName,
      body.email || null,
      body.phone || null,
      body.department_id || null,
      body.designation_id || null,
      body.employment_type_id || null,
      body.manager_id || null,
      body.joining_date || null,
      body.confirmation_date || null,
      body.status || "ACTIVE",
      body.date_of_birth || null,
      body.gender || null,
      body.blood_group || null,
      body.address_line1 || null,
      body.address_line2 || null,
      body.city || null,
      body.state || null,
      body.postal_code || null,
      body.country || "India",
      body.emergency_contact_name || null,
      body.emergency_contact_phone || null,
      id,
      associationId
    )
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
      DELETE FROM hr_employees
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