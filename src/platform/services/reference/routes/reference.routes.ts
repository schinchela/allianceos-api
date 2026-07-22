import { Hono } from "hono";

import {
  execute,
  getRequestContext,
  ok,
} from "../../../../shared/http";

import { referenceService } from "../reference.service";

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
      return ok(c, {
        providers: referenceService.listProviders(),
      });
    }),
);

referenceRoutes.post(
  "/search",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);

      const body = await c.req.json<{
        provider: string;
        query: string;
        limit?: number;
      }>();

      const items = await referenceService.search({
        provider: body.provider,
        tenantId: ctx.tenantId,
        query: body.query,
        limit: body.limit,
      });

      return ok(c, { items });
    }),
);

referenceRoutes.get(
  "/:provider/:id",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);

      const item = await referenceService.getById({
        provider: c.req.param("provider"),
        tenantId: ctx.tenantId,
        id: c.req.param("id"),
      });

      return ok(c, { item });
    }),
);