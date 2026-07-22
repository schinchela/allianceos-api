import { Hono } from "hono";
import { AccessMatrixService } from "./accessMatrix.service";
import { authMiddleware } from "../../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../../shared/middleware/permissionMiddleware";
import {
  getAuditActor,
  writeAuditLog,
} from "../../../shared/audit/auditLogger";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any): string {
  return (
    c.get("associationId") ||
    c.get("tenantId") ||
    c.req.header("x-tenant-id") ||
    "default_tenant"
  );
}

function getUserId(c: any): string | undefined {
  return c.get("userId") || c.req.header("x-user-id") || undefined;
}

function getRequiredUserId(c: any): string {
  const userId = c.req.param("userId");

  if (!userId) {
    throw new Error("User ID is required.");
  }

  return userId;
}

routes.get(
  "/options",
  authMiddleware,
  permissionMiddleware("access_matrix.manage"),
  async (c) => {
    const service = new AccessMatrixService(c.env.DB);
    const data = await service.listAccessOptions(getAssociationId(c));

    return c.json({
      success: true,
      data,
    });
  }
);

routes.get(
  "/users/:userId",
  authMiddleware,
  permissionMiddleware("access_matrix.manage"),
  async (c) => {
    const service = new AccessMatrixService(c.env.DB);

    const data = await service.getUserAccess(
      getAssociationId(c),
      getRequiredUserId(c)
    );

    return c.json({
      success: true,
      data,
    });
  }
);

routes.put(
  "/users/:userId/module-access",
  authMiddleware,
  permissionMiddleware("access_matrix.manage"),
  async (c) => {
    const body = await c.req.json<any>();
    const service = new AccessMatrixService(c.env.DB);

    const data = await service.saveUserModuleAccess(
      getAssociationId(c),
      getRequiredUserId(c),
      body.items || [],
      getUserId(c)
    );

    await writeAuditLog(c.env.DB, {
  ...getAuditActor(c),
  associationId: getAssociationId(c),
  moduleKey: "PLATFORM",
  moduleName: "Platform",
  entityType: "USER_ACCESS_MATRIX",
  entityId: getRequiredUserId(c),
  action: "MODULE_ACCESS_CHANGED",
  newValue: {
    userId: getRequiredUserId(c),
    items: body.items || [],
  },
  severity: "WARNING",
});

    return c.json({
      success: true,
      data,
    });
  }
);

routes.put(
  "/users/:userId/governance-access",
  authMiddleware,
  permissionMiddleware("access_matrix.manage"),
  async (c) => {
    const body = await c.req.json<any>();
    const service = new AccessMatrixService(c.env.DB);

    const data = await service.saveUserGovernanceAccess(
      getAssociationId(c),
      getRequiredUserId(c),
      body.items || [],
      getUserId(c)
    );

    return c.json({
      success: true,
      data,
    });
  }
);

routes.put(
  "/users/:userId/admin-function-access",
  authMiddleware,
  permissionMiddleware("access_matrix.manage"),
  async (c) => {
    const body = await c.req.json<any>();
    const service = new AccessMatrixService(c.env.DB);

    const data = await service.saveUserAdminFunctionAccess(
      getAssociationId(c),
      getRequiredUserId(c),
      body.items || [],
      getUserId(c)
    );
    await writeAuditLog(c.env.DB, {
  ...getAuditActor(c),
  associationId: getAssociationId(c),
  moduleKey: "PLATFORM",
  moduleName: "Platform",
  entityType: "USER_ACCESS_MATRIX",
  entityId: getRequiredUserId(c),
  action: "ADMIN_FUNCTION_ACCESS_CHANGED",
  newValue: {
    userId: getRequiredUserId(c),
    items: body.items || [],
  },
  severity: "WARNING",
});

    return c.json({
      success: true,
      data,
    });
  }
);

export default routes;