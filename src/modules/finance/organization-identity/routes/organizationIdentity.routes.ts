import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { OrganizationIdentityRepository } from "../repository/organizationIdentity.repository";
import { OrganizationIdentityService } from "../services/organizationIdentity.service";

type Bindings = {
  DB: D1Database;
};

type Variables = {
  tenantId?: string;
  userId?: string;
};

export const organizationIdentityRoutes = new Hono<{
  Bindings: Bindings;
  Variables: Variables;
}>();

const route = new (class extends BaseFinanceRoute {})();

function service(c: {
  env: Bindings;
}): OrganizationIdentityService {
  return new OrganizationIdentityService(
    new OrganizationIdentityRepository(c.env.DB),
  );
}

function coreTenantId(c: any): string {
  const value =
    c.req.header("x-tenant-id") ??
    c.get("tenantId") ??
    "";

  return String(value).trim();
}

organizationIdentityRoutes.get(
  "/profile",
  (c) =>
    route.execute(async () =>
      route.ok({
        profile: await service(c).getProfile(
          route.tenantCode(c),
          route.organizationId(c),
        ),
      }),
    ),
);

organizationIdentityRoutes.put(
  "/profile",
  (c) =>
    route.execute(async () =>
      route.ok({
        profile: await service(c).upsertProfile(
          route.tenantCode(c),
          coreTenantId(c),
          route.organizationId(c),
          route.userId(c),
          await route.json(c),
        ),
      }),
    ),
);

organizationIdentityRoutes.get(
  "/branches",
  (c) =>
    route.execute(async () =>
      route.ok({
        branches: await service(c).listBranches(
          route.tenantCode(c),
          route.organizationId(c),
        ),
      }),
    ),
);

organizationIdentityRoutes.post(
  "/branches",
  (c) =>
    route.execute(async () =>
      route.created({
        branch: await service(c).saveBranch(
          route.tenantCode(c),
          coreTenantId(c),
          route.organizationId(c),
          route.userId(c),
          await route.json(c),
        ),
      }),
    ),
);

organizationIdentityRoutes.put(
  "/branches/:id",
  (c) =>
    route.execute(async () =>
      route.ok({
        branch: await service(c).saveBranch(
          route.tenantCode(c),
          coreTenantId(c),
          route.organizationId(c),
          route.userId(c),
          await route.json(c),
          route.pathId(c, "id"),
        ),
      }),
    ),
);

organizationIdentityRoutes.delete(
  "/branches/:id",
  (c) =>
    route.execute(async () => {
      const body = await route.json<{
        expectedVersion: number;
      }>(c);

      await service(c).archiveBranch(
        route.tenantCode(c),
        route.organizationId(c),
        route.pathId(c, "id"),
        Number(body.expectedVersion),
        route.userId(c),
      );

      return route.deleted();
    }),
);

organizationIdentityRoutes.post(
  "/invoice-snapshots/resolve",
  (c) =>
    route.execute(async () =>
      route.created({
        snapshot: await service(c).resolveSnapshot(
          route.tenantCode(c),
          coreTenantId(c),
          route.organizationId(c),
          route.userId(c),
          await route.json(c),
        ),
      }),
    ),
);

organizationIdentityRoutes.get(
  "/invoice-snapshots/:id",
  (c) =>
    route.execute(async () =>
      route.ok({
        snapshot: await service(c).getSnapshot(
          route.tenantCode(c),
          route.organizationId(c),
          route.pathId(c, "id"),
        ),
      }),
    ),
);
