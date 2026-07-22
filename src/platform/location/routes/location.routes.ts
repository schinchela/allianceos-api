import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../shared/http";

import type { LocationRegionType } from "../entities/location.entity";
import { LocationRepository } from "../repository/location.repository";
import { LocationService } from "../services/location.service";

type Bindings = {
  DB: D1Database;
};

export const locationRoutes = new Hono<{
  Bindings: Bindings;
}>();

locationRoutes.get(
  "/:countryCode",
  async (c) =>
    execute(c, async () => {
      const service = new LocationService(
        new LocationRepository(c.env.DB),
      );

      const regions = await service.listByCountry(
        c.req.param("countryCode"),
      );

      return ok(c, { regions });
    }),
);

locationRoutes.get(
  "/:countryCode/type/:regionType",
  async (c) =>
    execute(c, async () => {
      const service = new LocationService(
        new LocationRepository(c.env.DB),
      );

      const regions = await service.listByType(
        c.req.param("countryCode"),
        c.req.param("regionType").toUpperCase() as LocationRegionType,
      );

      return ok(c, { regions });
    }),
);

locationRoutes.get(
  "/children/:parentRegionId",
  async (c) =>
    execute(c, async () => {
      const service = new LocationService(
        new LocationRepository(c.env.DB),
      );

      const regions = await service.listChildren(
        c.req.param("parentRegionId"),
      );

      return ok(c, { regions });
    }),
);

locationRoutes.get(
  "/:countryCode/search",
  async (c) =>
    execute(c, async () => {
      const service = new LocationService(
        new LocationRepository(c.env.DB),
      );

      const regions = await service.search(
        c.req.param("countryCode"),
        c.req.query("q") ?? "",
        Number(c.req.query("limit") ?? 20),
      );

      return ok(c, { regions });
    }),
);