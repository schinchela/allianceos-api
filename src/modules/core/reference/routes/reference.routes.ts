import { Hono } from "hono";

import {
  execute,
  getRequestContext,
  ok,
} from "../../../shared/http";

import { ReferenceService } from "../services/reference.service";

import {
  validateReferenceFavoriteToggleRequest,
  validateReferenceRecentRequest,
  validateReferenceSearchRequest,
  validateReferenceUsageRequest,
} from "../validators/reference.validator";

type Bindings = {
  DB: D1Database;
};

export const referenceRoutes = new Hono<{
  Bindings: Bindings;
}>();

referenceRoutes.get(
  "/providers",
  async (c) =>
    execute(c, async () => {
      const service = new ReferenceService(c.env.DB);

      return ok(c, {
        providers: service.listProviders(),
      });
    }),
);

referenceRoutes.post(
  "/search",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      const dto = validateReferenceSearchRequest(await c.req.json());

      const items = await service.search({
        tenantId: ctx.tenantId,
        providerKey: dto.provider,
        query: dto.query,
        limit: dto.limit,
      });

      return ok(c, { items });
    }),
);

referenceRoutes.get(
  "/:provider/:referenceId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      const item = await service.getById({
        tenantId: ctx.tenantId,
        providerKey: c.req.param("provider"),
        referenceId: c.req.param("referenceId"),
      });

      return ok(c, { item });
    }),
);

referenceRoutes.post(
  "/usage",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      if (!ctx.userId) {
        throw new Error("User context is required.");
      }

      const dto = validateReferenceUsageRequest(await c.req.json());

      await service.recordUsage({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        providerKey: dto.provider,
        referenceId: dto.referenceId,
        title: dto.title,
        subtitle: dto.subtitle,
        badge: dto.badge,
      });

      return ok(c, { recorded: true });
    }),
);

referenceRoutes.post(
  "/recent",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      if (!ctx.userId) {
        throw new Error("User context is required.");
      }

      const dto = validateReferenceRecentRequest(await c.req.json());

      const items = await service.listRecent({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        providerKey: dto.provider,
      });

      return ok(c, { items });
    }),
);

referenceRoutes.post(
  "/favorites",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      if (!ctx.userId) {
        throw new Error("User context is required.");
      }

      const dto = validateReferenceRecentRequest(await c.req.json());

      const items = await service.listFavorites({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        providerKey: dto.provider,
      });

      return ok(c, { items });
    }),
);

referenceRoutes.post(
  "/favorites/add",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      if (!ctx.userId) {
        throw new Error("User context is required.");
      }

      const dto = validateReferenceFavoriteToggleRequest(await c.req.json());

      await service.addFavorite({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        providerKey: dto.provider,
        referenceId: dto.referenceId,
        title: dto.title,
        subtitle: dto.subtitle,
        badge: dto.badge,
      });

      return ok(c, { added: true });
    }),
);

referenceRoutes.post(
  "/favorites/remove",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ReferenceService(c.env.DB);

      if (!ctx.userId) {
        throw new Error("User context is required.");
      }

      const dto = validateReferenceFavoriteToggleRequest(await c.req.json());

      await service.removeFavorite({
        tenantId: ctx.tenantId,
        userId: ctx.userId,
        providerKey: dto.provider,
        referenceId: dto.referenceId,
      });

      return ok(c, { removed: true });
    }),
);