import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";
import {
  getAuditActor,
  writeAuditLog,
} from "../../shared/audit/auditLogger";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const associationsRoutes = new Hono<{ Bindings: Bindings }>();

/*
|--------------------------------------------------------------------------
| ASSOCIATION LIST
|--------------------------------------------------------------------------
*/

associationsRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("associations.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(
        `
        SELECT
          id,
          name,
          slug,
          domain,
          logo_url,
          status,
          timezone,
          currency,
          country_code,
          locale,
          date_format,
          number_format,
          financial_year_start_month,
          financial_year_start_day,
          currency_symbol,
          created_at,
          updated_at
        FROM associations
        ORDER BY created_at DESC
        `
      )
      .all();

    return c.json(ok(result.results ?? []));
  }
);

/*
|--------------------------------------------------------------------------
| ASSOCIATION CREATE
|--------------------------------------------------------------------------
*/

associationsRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("associations.manage"),
  async (c) => {
    const body = await c.req.json<any>();

    const name = String(body.name || "").trim();
    const slug = String(body.slug || "").trim().toLowerCase();

    if (!name || !slug) {
      return c.json(
        {
          success: false,
          error: "Association name and slug are required",
        },
        400
      );
    }

    const existing = await c.env.DB
      .prepare(
        `
        SELECT id
        FROM associations
        WHERE lower(slug) = lower(?)
        LIMIT 1
        `
      )
      .bind(slug)
      .first<any>();

    if (existing) {
      return c.json(
        {
          success: false,
          error: "Association slug already exists. Please choose another slug.",
        },
        409
      );
    }

    const id = crypto.randomUUID();

    const status = body.status || "ACTIVE";
    const timezone = body.timezone || "Asia/Kolkata";
    const currency = body.currency || "INR";
    const countryCode = body.countryCode || body.country_code || "IN";
    const locale = body.locale || "en-IN";
    const dateFormat = body.dateFormat || body.date_format || "DD/MM/YYYY";
    const numberFormat = body.numberFormat || body.number_format || "INDIAN";
    const financialYearStartMonth = Number(
      body.financialYearStartMonth ||
        body.financial_year_start_month ||
        4
    );
    const financialYearStartDay = Number(
      body.financialYearStartDay ||
        body.financial_year_start_day ||
        1
    );
    const currencySymbol =
      body.currencySymbol || body.currency_symbol || "₹";

    await c.env.DB
      .prepare(
        `
        INSERT INTO associations (
          id,
          name,
          slug,
          domain,
          logo_url,
          status,
          timezone,
          currency,
          country_code,
          locale,
          date_format,
          number_format,
          financial_year_start_month,
          financial_year_start_day,
          currency_symbol,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(
        id,
        name,
        slug,
        body.domain || null,
        body.logoUrl || body.logo_url || null,
        status,
        timezone,
        currency,
        countryCode,
        locale,
        dateFormat,
        numberFormat,
        financialYearStartMonth,
        financialYearStartDay,
        currencySymbol
      )
      .run();
          await c.env.DB
      .prepare(
        `
        INSERT OR IGNORE INTO tenant_provisioning (
          id,
          association_id,
          database_name,
          database_identifier,
          database_type,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, NULL, 'D1', 'ACTIVE', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(`tp_${id}`, id, `allianceos_${slug}`)
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: id,
      moduleKey: "PLATFORM",
      moduleName: "Platform",
      entityType: "ASSOCIATION",
      entityId: id,
      action: "ASSOCIATION_CREATED",
      newValue: {
        id,
        name,
        slug,
        domain: body.domain || null,
        logoUrl: body.logoUrl || body.logo_url || null,
        status,
        timezone,
        currency,
        countryCode,
        locale,
        dateFormat,
        numberFormat,
        financialYearStartMonth,
        financialYearStartDay,
        currencySymbol,
      },
      severity: "INFO",
    });

    return c.json(ok({ id }));
  }
);

/*
|--------------------------------------------------------------------------
| ASSOCIATION 360
|--------------------------------------------------------------------------
*/

associationsRoutes.get(
  "/:id",
  authMiddleware,
  permissionMiddleware("associations.manage"),
  async (c) => {
    const associationId = c.req.param("id");

    if (!associationId) {
      return c.json(
        {
          success: false,
          error: "Association ID is required",
        },
        400
      );
    }

    const association = await c.env.DB
      .prepare(
        `
        SELECT
          id,
          name,
          slug,
          domain,
          logo_url,
          status,
          timezone,
          currency,
          country_code,
          locale,
          date_format,
          number_format,
          financial_year_start_month,
          financial_year_start_day,
          currency_symbol,
          created_at,
          updated_at,
          database_name,
          database_identifier
        FROM associations
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(associationId)
      .first();

    if (!association) {
      return c.json({
        success: false,
        error: "Association not found",
      });
    }

    /*
    ----------------------------------------------------------------------
    USERS
    ----------------------------------------------------------------------
    */

    let users: any[] = [];

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT
            id,
            name,
            email,
            user_type,
            status,
            created_at
          FROM users
          WHERE association_id = ?
          ORDER BY created_at DESC
          `
        )
        .bind(associationId)
        .all();

      users = result.results || [];
    } catch {
      users = [];
    }
        /*
    ----------------------------------------------------------------------
    MODULES
    ----------------------------------------------------------------------
    */

    let modules: any[] = [];

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT *
          FROM association_modules
          WHERE association_id = ?
          `
        )
        .bind(associationId)
        .all();

      modules = result.results || [];
    } catch {
      modules = [];
    }

    /*
    ----------------------------------------------------------------------
    DATABASE DOCTOR
    ----------------------------------------------------------------------
    */

    let databaseDoctorRuns: any[] = [];

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT
            id,
            status,
            run_type,
            total_findings,
            total_repairs,
            total_errors,
            started_at,
            completed_at
          FROM database_doctor_runs
          WHERE association_id = ?
          ORDER BY started_at DESC
          LIMIT 20
          `
        )
        .bind(associationId)
        .all();

      databaseDoctorRuns = result.results || [];
    } catch {
      databaseDoctorRuns = [];
    }

    /*
    ----------------------------------------------------------------------
    SUMMARY
    ----------------------------------------------------------------------
    */

    const summary = {
      totalUsers: users.length,

      activeUsers: users.filter(
        (u) => String(u.status).toUpperCase() === "ACTIVE"
      ).length,

      totalModules: modules.length,

      enabledModules: modules.filter(
        (m) =>
          m.enabled === 1 ||
          m.is_enabled === 1 ||
          m.status === "ACTIVE"
      ).length,

      doctorRuns: databaseDoctorRuns.length,

      doctorFailures: databaseDoctorRuns.filter(
        (r) => r.status === "FAILED"
      ).length,
    };

    return c.json(
      ok({
        association,
        users,
        modules,
        databaseDoctorRuns,
        summary,
      })
    );
  }
);

/*
|--------------------------------------------------------------------------
| UPDATE ASSOCIATION PROFILE
|--------------------------------------------------------------------------
*/

associationsRoutes.patch(
  "/:id/profile",
  authMiddleware,
  permissionMiddleware("associations.manage"),
  async (c) => {
    const associationId = c.req.param("id");

    if (!associationId) {
      return c.json(
        {
          success: false,
          error: "Association ID is required",
        },
        400
      );
    }

    const body = await c.req.json<any>();

    const existing = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM associations
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(associationId)
      .first<any>();

    if (!existing) {
      return c.json(
        {
          success: false,
          error: "Association not found",
        },
        404
      );
    }
        const name = String(body.name || existing.name || "").trim();

    if (!name) {
      return c.json(
        {
          success: false,
          error: "Association name is required",
        },
        400
      );
    }

    const nextValue = {
      name,
      domain: body.domain ?? existing.domain ?? null,
      logoUrl: body.logoUrl ?? body.logo_url ?? existing.logo_url ?? null,
      status: body.status || existing.status || "ACTIVE",
      timezone: body.timezone || existing.timezone || "Asia/Kolkata",
      currency: body.currency || existing.currency || "INR",
      countryCode:
        body.countryCode || body.country_code || existing.country_code || "IN",
      locale: body.locale || existing.locale || "en-IN",
      dateFormat:
        body.dateFormat || body.date_format || existing.date_format || "DD/MM/YYYY",
      numberFormat:
        body.numberFormat ||
        body.number_format ||
        existing.number_format ||
        "INDIAN",
      financialYearStartMonth: Number(
        body.financialYearStartMonth ||
          body.financial_year_start_month ||
          existing.financial_year_start_month ||
          4
      ),
      financialYearStartDay: Number(
        body.financialYearStartDay ||
          body.financial_year_start_day ||
          existing.financial_year_start_day ||
          1
      ),
      currencySymbol:
        body.currencySymbol ||
        body.currency_symbol ||
        existing.currency_symbol ||
        "₹",
    };

    await c.env.DB
      .prepare(
        `
        UPDATE associations
        SET
          name = ?,
          domain = ?,
          logo_url = ?,
          status = ?,
          timezone = ?,
          currency = ?,
          country_code = ?,
          locale = ?,
          date_format = ?,
          number_format = ?,
          financial_year_start_month = ?,
          financial_year_start_day = ?,
          currency_symbol = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(
        nextValue.name,
        nextValue.domain,
        nextValue.logoUrl,
        nextValue.status,
        nextValue.timezone,
        nextValue.currency,
        nextValue.countryCode,
        nextValue.locale,
        nextValue.dateFormat,
        nextValue.numberFormat,
        nextValue.financialYearStartMonth,
        nextValue.financialYearStartDay,
        nextValue.currencySymbol,
        associationId
      )
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId,
      moduleKey: "PLATFORM",
      moduleName: "Platform",
      entityType: "ASSOCIATION",
      entityId: associationId,
      action: "ASSOCIATION_PROFILE_UPDATED",
      oldValue: {
        name: existing.name,
        domain: existing.domain,
        logoUrl: existing.logo_url,
        status: existing.status,
        timezone: existing.timezone,
        currency: existing.currency,
        countryCode: existing.country_code,
        locale: existing.locale,
        dateFormat: existing.date_format,
        numberFormat: existing.number_format,
        financialYearStartMonth: existing.financial_year_start_month,
        financialYearStartDay: existing.financial_year_start_day,
        currencySymbol: existing.currency_symbol,
      },
      newValue: nextValue,
      severity: "INFO",
    });

    return c.json(ok({ updated: true }));
  }
);

export default associationsRoutes;