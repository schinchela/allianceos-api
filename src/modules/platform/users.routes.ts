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

const usersRoutes = new Hono<{ Bindings: Bindings }>();

usersRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const result = await c.env.DB
      .prepare(`
        SELECT
          id,
          association_id,
          name,
          email,
          user_type,
          status,
          created_at,
          updated_at
        FROM users
        ORDER BY created_at DESC
      `)
      .all();

    return c.json(ok(result.results ?? []));
  },
);

usersRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const body = await c.req.json<any>();

    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();

    if (!name || !email) {
      return c.json(
        {
          success: false,
          error: "User name and email are required",
        },
        400,
      );
    }

    const id = crypto.randomUUID();

    await c.env.DB
      .prepare(
        `
        INSERT INTO users (
          id,
          association_id,
          name,
          email,
          user_type,
          status,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `,
      )
      .bind(
        id,
        body.associationId || body.association_id || null,
        name,
        email,
        body.userType || body.user_type || "ASSOCIATION_USER",
        body.status || "ACTIVE",
      )
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: body.associationId || body.association_id || null,
      moduleKey: "PLATFORM",
      moduleName: "Platform",
      entityType: "USER",
      entityId: id,
      action: "USER_CREATED",
      newValue: {
        id,
        name,
        email,
        associationId: body.associationId || body.association_id || null,
        userType: body.userType || body.user_type || "ASSOCIATION_USER",
        status: body.status || "ACTIVE",
      },
      severity: "INFO",
    });

    return c.json(ok({ id }));
  },
);

usersRoutes.post(
  "/:id/reset-password",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const userId = c.req.param("id");
    const body = await c.req.json<any>();

    if (!userId) {
      return c.json(
        {
          success: false,
          error: "User ID is required",
        },
        400,
      );
    }

    const password = String(body.password || "").trim();

    if (password.length < 8) {
      return c.json(
        {
          success: false,
          error: "Password must be at least 8 characters",
        },
        400,
      );
    }

    const encoder = new TextEncoder();
    const salt = crypto.randomUUID();

    const key = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      "PBKDF2",
      false,
      ["deriveBits"],
    );

    const bits = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt: encoder.encode(salt),
        iterations: 100000,
        hash: "SHA-256",
      },
      key,
      256,
    );

    const passwordHash = Array.from(new Uint8Array(bits))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");

    const formattedPasswordHash =
      `pbkdf2_sha256$100000$${salt}$${passwordHash}`;

    await c.env.DB
      .prepare(
        `
        UPDATE users
        SET
          password_hash = ?,
          force_password_change = 1,
          password_updated_at = CURRENT_TIMESTAMP,
          failed_login_attempts = 0,
          locked_until = NULL,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
      )
      .bind(formattedPasswordHash, userId)
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "PLATFORM",
      moduleName: "Platform",
      entityType: "USER",
      entityId: userId,
      action: "PASSWORD_RESET",
      newValue: {
        forcePasswordChange: true,
      },
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "Password reset successfully.",
    });
  },
);

usersRoutes.post(
  "/:id/force-password-change",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const userId = c.req.param("id");

    if (!userId) {
      return c.json(
        {
          success: false,
          error: "User ID is required",
        },
        400,
      );
    }

    await c.env.DB
      .prepare(
        `
        UPDATE users
        SET
          force_password_change = 1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
      )
      .bind(userId)
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "PLATFORM",
      moduleName: "Platform",
      entityType: "USER",
      entityId: userId,
      action: "FORCE_PASSWORD_CHANGE",
      newValue: {
        forcePasswordChange: true,
      },
      severity: "WARNING",
    });

    return c.json({
      success: true,
      message: "User will be required to change password at next login.",
    });
  },
);

usersRoutes.patch(
  "/:id/status",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const userId = c.req.param("id");
    const body = await c.req.json<any>();

    if (!userId) {
      return c.json(
        {
          success: false,
          error: "User ID is required",
        },
        400,
      );
    }

    const status = String(body.status || "").trim().toUpperCase();

    const oldUser = await c.env.DB
      .prepare(
        `
        SELECT id, status
        FROM users
        WHERE id = ?
        LIMIT 1
        `,
      )
      .bind(userId)
      .first<any>();

    if (!["ACTIVE", "INACTIVE", "SUSPENDED"].includes(status)) {
      return c.json(
        {
          success: false,
          error: "Invalid user status",
        },
        400,
      );
    }

    await c.env.DB
      .prepare(
        `
        UPDATE users
        SET
          status = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `,
      )
      .bind(status, userId)
      .run();

    await writeAuditLog(c.env.DB, {
      ...getAuditActor(c),
      associationId: null,
      moduleKey: "PLATFORM",
      moduleName: "Platform",
      entityType: "USER",
      entityId: userId,
      action: "USER_STATUS_CHANGED",
      oldValue: {
        status: oldUser?.status || null,
      },
      newValue: {
        status,
      },
      severity: status === "ACTIVE" ? "INFO" : "WARNING",
    });

    return c.json({
      success: true,
      message: "User status updated.",
    });
  },
);

usersRoutes.get(
  "/:id",
  authMiddleware,
  permissionMiddleware("users.manage"),
  async (c) => {
    const userId = c.req.param("id");

    const user = await c.env.DB
      .prepare(
        `
        SELECT
          u.id,
          u.association_id,
          u.name,
          u.email,
          u.user_type,
          u.status,
          u.created_at,
          u.updated_at,
          a.name AS association_name,
          a.slug AS association_slug,
          a.domain AS association_domain
        FROM users u
        LEFT JOIN associations a
          ON a.id = u.association_id
        WHERE u.id = ?
        LIMIT 1
        `,
      )
      .bind(userId)
      .first<any>();

    if (!user) {
      return c.json({
        success: false,
        error: "User not found",
      });
    }

    let roles: any[] = [];
    let moduleAccess: any[] = [];
    let governanceAccess: any[] = [];
    let adminFunctionAccess: any[] = [];
    let auditActivity: any[] = [];

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT
            r.id,
            r.association_id,
            r.role_key,
            r.role_name,
            r.is_system
          FROM user_roles ur
          JOIN roles r
            ON r.id = ur.role_id
          WHERE ur.user_id = ?
          ORDER BY r.is_system DESC, r.role_name
          `,
        )
        .bind(userId)
        .all();

      roles = result.results || [];
    } catch {
      roles = [];
    }

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT
            uma.*,
            pm.module_name,
            pm.description
          FROM user_module_access uma
          LEFT JOIN platform_modules pm
            ON pm.module_key = uma.module_key
          WHERE uma.user_id = ?
          AND uma.is_active = 1
          ORDER BY uma.module_key
          `,
        )
        .bind(userId)
        .all();

      moduleAccess = result.results || [];
    } catch {
      moduleAccess = [];
    }

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT *
          FROM user_governance_access
          WHERE user_id = ?
          AND is_active = 1
          ORDER BY governance_domain
          `,
        )
        .bind(userId)
        .all();

      governanceAccess = result.results || [];
    } catch {
      governanceAccess = [];
    }

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT *
          FROM user_admin_function_access
          WHERE user_id = ?
          AND is_active = 1
          ORDER BY function_key
          `,
        )
        .bind(userId)
        .all();

      adminFunctionAccess = result.results || [];
    } catch {
      adminFunctionAccess = [];
    }

    try {
      const result = await c.env.DB
        .prepare(
          `
          SELECT
            id,
            association_id,
            module_key,
            module_name,
            entity_type,
            entity_id,
            action,
            action_by_user_id,
            action_by_name,
            created_at
          FROM administration_audit_log
          WHERE action_by_user_id = ?
          ORDER BY created_at DESC
          LIMIT 50
          `,
        )
        .bind(userId)
        .all();

      auditActivity = result.results || [];
    } catch {
      auditActivity = [];
    }

    const summary = {
      roles: roles.length,
      moduleAccess: moduleAccess.length,
      governanceAccess: governanceAccess.length,
      adminFunctionAccess: adminFunctionAccess.length,
      auditEvents: auditActivity.length,
      isPlatformUser: !user.association_id,
      isAssociationUser: !!user.association_id,
    };

    return c.json(
      ok({
        user,
        roles,
        moduleAccess,
        governanceAccess,
        adminFunctionAccess,
        auditActivity,
        summary,
      }),
    );
  },
);

export default usersRoutes;