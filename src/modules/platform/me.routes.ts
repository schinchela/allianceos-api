import { Hono } from "hono";
import { ok } from "../../shared/responses/apiResponse";
import { authMiddleware } from "../../shared/middleware/authMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const meRoutes = new Hono<{ Bindings: Bindings }>();

function getUserId(c: any): string | null {
  return c.get("userId") || c.req.header("x-user-id") || null;
}

meRoutes.get("/access", authMiddleware, async (c) => {
  const userId = getUserId(c);

  if (!userId) {
    return c.json(
      {
        success: false,
        error: "User context missing.",
      },
      401
    );
  }

  const user = await c.env.DB
    .prepare(
      `
      SELECT
        id,
        association_id,
        name,
        email,
        user_type,
        status
      FROM users
      WHERE id = ?
      LIMIT 1
      `
    )
    .bind(userId)
    .first<any>();

  if (!user) {
    return c.json(
      {
        success: false,
        error: "User not found.",
      },
      404
    );
  }

  const isSuperAdmin =
    user.user_type === "SUPER_ADMIN" ||
    user.user_type === "PLATFORM_ADMIN";

  const [moduleAccess, governanceAccess, adminFunctionAccess] =
    await Promise.all([
      getModuleAccess(c.env.DB, user.id, isSuperAdmin),
      getGovernanceAccess(c.env.DB, user.id, isSuperAdmin),
      getAdminFunctionAccess(c.env.DB, user.id, isSuperAdmin),
    ]);

  return c.json(
    ok({
      user,
      isSuperAdmin,
      moduleAccess,
      governanceAccess,
      adminFunctionAccess,
      allowedModuleKeys: moduleAccess.map((item: any) => item.module_key),
      allowedGovernanceDomains: governanceAccess.map(
        (item: any) => item.governance_domain
      ),
      allowedAdminFunctions: adminFunctionAccess.map(
        (item: any) => item.function_key
      ),
    })
  );
});

async function getModuleAccess(
  db: D1Database,
  userId: string,
  isSuperAdmin: boolean
) {
  if (isSuperAdmin) {
    try {
      const result = await db
        .prepare(
          `
          SELECT
            module_key,
            1 AS can_view,
            1 AS can_manage,
            1 AS is_active
          FROM platform_modules
          WHERE is_active = 1
          ORDER BY sort_order, module_name
          `
        )
        .all<any>();

      return result.results || [];
    } catch {
      return [];
    }
  }

  try {
    const result = await db
      .prepare(
        `
        SELECT *
        FROM user_module_access
        WHERE user_id = ?
        AND is_active = 1
        AND can_view = 1
        ORDER BY module_key
        `
      )
      .bind(userId)
      .all<any>();

    return result.results || [];
  } catch {
    return [];
  }
}

async function getGovernanceAccess(
  db: D1Database,
  userId: string,
  isSuperAdmin: boolean
) {
  if (isSuperAdmin) {
    return [
      { governance_domain: "HR", can_view_tasks: 1, can_approve: 1 },
      { governance_domain: "MEMBERSHIP", can_view_tasks: 1, can_approve: 1 },
      { governance_domain: "FINANCE", can_view_tasks: 1, can_approve: 1 },
      { governance_domain: "ADMINISTRATION", can_view_tasks: 1, can_approve: 1 },
      { governance_domain: "AUDIT", can_view_tasks: 1, can_approve: 1 },
      { governance_domain: "EVENTS", can_view_tasks: 1, can_approve: 1 },
    ];
  }

  try {
    const result = await db
      .prepare(
        `
        SELECT *
        FROM user_governance_access
        WHERE user_id = ?
        AND is_active = 1
        AND can_view_tasks = 1
        ORDER BY governance_domain
        `
      )
      .bind(userId)
      .all<any>();

    return result.results || [];
  } catch {
    return [];
  }
}

async function getAdminFunctionAccess(
  db: D1Database,
  userId: string,
  isSuperAdmin: boolean
) {
  if (isSuperAdmin) {
    return [
      { function_key: "APPROVAL_CENTER", can_access: 1, can_configure: 1 },
      { function_key: "WORKFLOW_DESIGNER", can_access: 1, can_configure: 1 },
      { function_key: "ESCALATION_ENGINE", can_access: 1, can_configure: 1 },
      { function_key: "DELEGATION_MATRIX", can_access: 1, can_configure: 1 },
      { function_key: "COMMITTEES", can_access: 1, can_configure: 1 },
      { function_key: "AUDIT_CENTER", can_access: 1, can_configure: 1 },
    ];
  }

  try {
    const result = await db
      .prepare(
        `
        SELECT *
        FROM user_admin_function_access
        WHERE user_id = ?
        AND is_active = 1
        AND can_access = 1
        ORDER BY function_key
        `
      )
      .bind(userId)
      .all<any>();

    return result.results || [];
  } catch {
    return [];
  }
}

export default meRoutes;