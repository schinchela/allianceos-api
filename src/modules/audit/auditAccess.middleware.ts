import type {
  MiddlewareHandler,
} from "hono";

type Bindings = {
  DB: D1Database;
};

type Variables = {
  userId?: string;
};

export const requireFinanceAuditAccess: MiddlewareHandler<{
  Bindings: Bindings;
  Variables: Variables;
}> = async (c, next) => {
  const userId =
    c.get("userId") ||
    c.req.header("x-user-id");

  if (!userId) {
    return c.json(
      {
        success: false,
        error:
          "User context is required.",
      },
      401,
    );
  }

  const user = await c.env.DB
    .prepare(
      `
      SELECT
        id,
        user_type
      FROM users
      WHERE id = ?
        AND status = 'ACTIVE'
      LIMIT 1
      `,
    )
    .bind(userId)
    .first<{
      id: string;
      user_type: string;
    }>();

  if (!user) {
    return c.json(
      {
        success: false,
        error:
          "Active user was not found.",
      },
      401,
    );
  }

  const userType = String(
    user.user_type || "",
  ).toUpperCase();

  if (
    userType === "SUPER_ADMIN" ||
    userType === "PLATFORM_ADMIN"
  ) {
    await next();
    return;
  }

  const access = await c.env.DB
    .prepare(
      `
      SELECT
        can_view_tasks
      FROM user_governance_access
      WHERE user_id = ?
        AND governance_domain = 'AUDIT'
        AND is_active = 1
        AND can_view_tasks = 1
      LIMIT 1
      `,
    )
    .bind(userId)
    .first<{
      can_view_tasks: number;
    }>();

  if (!access) {
    return c.json(
      {
        success: false,
        error:
          "Finance Audit governance access is required.",
      },
      403,
    );
  }

  await next();
};
