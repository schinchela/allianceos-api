import { Hono } from "hono";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { Bindings } from "../../types/env";

const app = new Hono<{ Bindings: Bindings }>();

app.get("/global", authMiddleware, async (c) => {
  try {
    const associationId = c.get("associationId");
    const q = c.req.query("q")?.trim() || "";

    if (!q) {
      return c.json({
        success: true,
        data: {
          members: [],
          employees: [],
          companies: [],
          applications: [],
        },
      });
    }

    const like = `%${q}%`;

    const [members, employees, companies, applications] = await Promise.all([
      c.env.DB.prepare(
        `
        SELECT
          id,
          company_name,
          trade_name,
          membership_number,
          email,
          phone,
          status
        FROM companies
        WHERE association_id = ?
          AND (
            company_name LIKE ?
            OR trade_name LIKE ?
            OR membership_number LIKE ?
            OR email LIKE ?
            OR phone LIKE ?
          )
        ORDER BY created_at DESC
        LIMIT 5
        `
      )
        .bind(associationId, like, like, like, like, like)
        .all(),

      c.env.DB.prepare(
        `
        SELECT
          e.id,
          e.employee_number,
          e.display_name,
          e.email,
          e.phone,
          e.status,
          d.department_name,
          des.designation_name
        FROM hr_employees e
        LEFT JOIN hr_departments d
          ON d.id = e.department_id
        LEFT JOIN hr_designations des
          ON des.id = e.designation_id
        WHERE e.association_id = ?
          AND (
            e.display_name LIKE ?
            OR e.employee_number LIKE ?
            OR e.email LIKE ?
            OR e.phone LIKE ?
          )
        ORDER BY e.created_at DESC
        LIMIT 5
        `
      )
        .bind(associationId, like, like, like, like)
        .all(),

      c.env.DB.prepare(
        `
        SELECT
          id,
          company_name,
          trade_name,
          membership_number,
          email,
          phone,
          status
        FROM companies
        WHERE association_id = ?
          AND (
            company_name LIKE ?
            OR trade_name LIKE ?
            OR membership_number LIKE ?
            OR email LIKE ?
            OR phone LIKE ?
          )
        ORDER BY created_at DESC
        LIMIT 5
        `
      )
        .bind(associationId, like, like, like, like, like)
        .all(),

      c.env.DB.prepare(
  `
  SELECT
    id,
    application_number,
    organization_name,
    trade_name,
    email,
    phone,
    status
  FROM membership_applications
  WHERE association_id = ?
    AND (
      application_number LIKE ?
      OR organization_name LIKE ?
      OR trade_name LIKE ?
      OR email LIKE ?
      OR phone LIKE ?
    )
  ORDER BY created_at DESC
  LIMIT 5
  `
)
  .bind(associationId, like, like, like, like, like)
  .all(),
    ]);

    return c.json({
      success: true,
      data: {
        members: members.results || [],
        employees: employees.results || [],
        companies: companies.results || [],
        applications: applications.results || [],
      },
    });
  } catch (err) {
    console.error("Global search failed:", err);

    return c.json(
      {
        success: false,
        error: {
          message: "Global search failed",
        },
      },
      500
    );
  }
});

export default app;