import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../shared/http";

import { TimeZoneRepository } from "../repository/timeZone.repository";
import { TimeZoneService } from "../services/timeZone.service";

type Bindings = {
  DB: D1Database;
};

export const timeZoneRoutes = new Hono<{
  Bindings: Bindings;
}>();

timeZoneRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const service = new TimeZoneService(
        new TimeZoneRepository(c.env.DB),
      );

      const timeZones = await service.listActive();

      return ok(c, { timeZones });
    }),
);

timeZoneRoutes.get(
  "/by-id",
  async (c) =>
    execute(c, async () => {
      const service = new TimeZoneService(
        new TimeZoneRepository(c.env.DB),
      );

      const value = c.req.query("value");

      if (!value) {
        throw new Error("Time zone value is required.");
      }

      const timeZone = await service.getByTimeZoneId(value);

      return ok(c, { timeZone });
    }),
);

timeZoneRoutes.get(
  "/:timeZoneId",
  async (c) =>
    execute(c, async () => {
      const service = new TimeZoneService(
        new TimeZoneRepository(c.env.DB),
      );

      const timeZone = await service.getByTimeZoneId(
        c.req.param("timeZoneId"),
      );

      return ok(c, { timeZone });
    }),
);

timeZoneRoutes.get(
  "/country/:countryCode",
  async (c) =>
    execute(c, async () => {
      const service = new TimeZoneService(
        new TimeZoneRepository(c.env.DB),
      );

      const timeZones = await service.listByCountry(
        c.req.param("countryCode"),
      );

      return ok(c, { timeZones });
    }),
);