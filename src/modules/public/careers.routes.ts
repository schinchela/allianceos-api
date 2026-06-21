import { Hono } from "hono";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

async function getAssociationBySlug(db: D1Database, slug: string) {
  return db
    .prepare(
      `
      SELECT id, name, slug
      FROM associations
      WHERE slug = ?
      LIMIT 1
      `
    )
    .bind(slug)
    .first<any>();
}

function makeCandidateCode(count: number) {
  return `CAN-${String(count + 1).padStart(4, "0")}`;
}

routes.get("/:slug", async (c) => {
  try {
    const slug = c.req.param("slug");
    const association = await getAssociationBySlug(c.env.DB, slug);

    if (!association) {
      return c.json(
        { success: false, error: "Association not found" },
        404
      );
    }

    const rows = await c.env.DB
      .prepare(
        `
        SELECT
          jo.*,
          d.department_name,
          g.designation_name,
          et.type_name AS employment_type_name
        FROM hr_job_openings jo
        LEFT JOIN hr_departments d
          ON d.id = jo.department_id
          AND d.association_id = jo.association_id
        LEFT JOIN hr_designations g
          ON g.id = jo.designation_id
          AND g.association_id = jo.association_id
        LEFT JOIN hr_employment_types et
          ON et.id = jo.employment_type_id
          AND et.association_id = jo.association_id
        WHERE jo.association_id = ?
        AND jo.status = 'OPEN'
        ORDER BY jo.created_at DESC
        `
      )
      .bind(association.id)
      .all();

    return c.json({
      success: true,
      data: {
        association,
        jobs: rows.results || [],
      },
    });
  } catch (error: any) {
    return c.json(
      { success: false, error: error.message || "Failed to load careers" },
      400
    );
  }
});

routes.get("/:slug/:jobId", async (c) => {
  try {
    const slug = c.req.param("slug");
    const jobId = c.req.param("jobId");

    const association = await getAssociationBySlug(c.env.DB, slug);

    if (!association) {
      return c.json(
        { success: false, error: "Association not found" },
        404
      );
    }

    const job = await c.env.DB
      .prepare(
        `
        SELECT
          jo.*,
          d.department_name,
          g.designation_name,
          et.type_name AS employment_type_name
        FROM hr_job_openings jo
        LEFT JOIN hr_departments d
          ON d.id = jo.department_id
          AND d.association_id = jo.association_id
        LEFT JOIN hr_designations g
          ON g.id = jo.designation_id
          AND g.association_id = jo.association_id
        LEFT JOIN hr_employment_types et
          ON et.id = jo.employment_type_id
          AND et.association_id = jo.association_id
        WHERE jo.association_id = ?
        AND jo.id = ?
        AND jo.status = 'OPEN'
        LIMIT 1
        `
      )
      .bind(association.id, jobId)
      .first<any>();

    if (!job) {
      return c.json(
        { success: false, error: "Job opening not found" },
        404
      );
    }

    return c.json({
      success: true,
      data: {
        association,
        job,
      },
    });
  } catch (error: any) {
    return c.json(
      { success: false, error: error.message || "Failed to load job" },
      400
    );
  }
});

routes.post("/:slug/:jobId/apply", async (c) => {
  try {
    const slug = c.req.param("slug");
    const jobId = c.req.param("jobId");
    const body = await c.req.json<any>();

    const association = await getAssociationBySlug(c.env.DB, slug);

    if (!association) {
      return c.json(
        { success: false, error: "Association not found" },
        404
      );
    }

    const job = await c.env.DB
      .prepare(
        `
        SELECT id
        FROM hr_job_openings
        WHERE association_id = ?
        AND id = ?
        AND status = 'OPEN'
        LIMIT 1
        `
      )
      .bind(association.id, jobId)
      .first<any>();

    if (!job) {
      return c.json(
        { success: false, error: "Job opening not found" },
        404
      );
    }

    if (!body.first_name || !body.email) {
      return c.json(
        { success: false, error: "First name and email are required" },
        400
      );
    }

    const countRow = await c.env.DB
      .prepare(
        `
        SELECT COUNT(*) AS total
        FROM hr_candidates
        WHERE association_id = ?
        `
      )
      .bind(association.id)
      .first<any>();

    const candidateId = crypto.randomUUID();
    const applicationId = crypto.randomUUID();
    const candidateCode = makeCandidateCode(Number(countRow?.total || 0));

    const displayName = [body.first_name, body.last_name]
      .filter(Boolean)
      .join(" ");

    await c.env.DB
      .prepare(
        `
        INSERT INTO hr_candidates (
          id,
          association_id,
          candidate_code,
          first_name,
          last_name,
          display_name,
          email,
          phone,
          location,
          total_experience_years,
          current_employer,
          current_ctc,
          expected_ctc,
          resume_url,
          source,
          status,
          notes,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,
          ?,datetime('now'),datetime('now')
        )
        `
      )
      .bind(
        candidateId,
        association.id,
        candidateCode,
        body.first_name,
        body.last_name || null,
        displayName,
        body.email,
        body.phone || null,
        body.location || null,
        Number(body.total_experience_years || 0),
        body.current_employer || null,
        Number(body.current_ctc || 0),
        Number(body.expected_ctc || 0),
        body.resume_url || null,
        body.source || "CAREERS_PORTAL",
        "NEW",
        body.notes || null
      )
      .run();

    await c.env.DB
      .prepare(
        `
        INSERT INTO hr_applications (
          id,
          association_id,
          candidate_id,
          job_opening_id,
          applied_date,
          source,
          current_stage,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?,?,?,?,
          ?,datetime('now'),datetime('now')
        )
        `
      )
      .bind(
        applicationId,
        association.id,
        candidateId,
        jobId,
        new Date().toISOString().slice(0, 10),
        body.source || "CAREERS_PORTAL",
        "SCREENING",
        "ACTIVE",
        body.notes || null
      )
      .run();

    return c.json({
      success: true,
      data: {
        candidate_id: candidateId,
        application_id: applicationId,
        candidate_code: candidateCode,
      },
    });
  } catch (error: any) {
    return c.json(
      { success: false, error: error.message || "Failed to apply" },
      400
    );
  }
});

export default routes;