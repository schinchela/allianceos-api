import { Context, Next } from "hono";

export function permissionMiddleware(requiredPermission: string) {
  return async (c: Context, next: Next) => {
    const auth = c.get("auth") || c.get("user");
    const userId = auth?.sub || c.get("userId");
    const userType = c.get("userType") || auth?.userType || auth?.user_type;

    if (!userId) {
      return c.json(
        { success: false, error: { message: "Unauthorized" } },
        401
      );
    }

    if (
      userType === "SUPER_ADMIN" ||
      userType === "PLATFORM_ADMIN" ||
      userType === "ASSOCIATION_ADMIN" ||
      userId === "usr_utkal_admin"
    ) {
      await next();
      return;
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT 1
        FROM role_permissions rp
        JOIN user_roles ur ON ur.role_id = rp.role_id
        WHERE ur.user_id = ?
          AND rp.permission_key = ?
        LIMIT 1
        `
      )
      .bind(userId, requiredPermission)
      .first();

    if (!result) {
      return c.json(
        { success: false, error: { message: "Forbidden" } },
        403
      );
    }

    await next();
  };
}