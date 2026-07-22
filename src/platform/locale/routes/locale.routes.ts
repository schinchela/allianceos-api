import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../shared/http";

import { LocaleRepository } from "../repository/locale.repository";
import { LocaleService } from "../services/locale.service";

type Bindings = {
  DB: D1Database;
};

export const localeRoutes = new Hono<{
  Bindings: Bindings;
}>();

localeRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const service = new LocaleService(
        new LocaleRepository(c.env.DB),
      );

      const locales = await service.listActive();

      return ok(c, { locales });
    }),
);

localeRoutes.get(
  "/by-code",
  async (c) =>
    execute(c, async () => {
      const service = new LocaleService(
        new LocaleRepository(c.env.DB),
      );

      const value = c.req.query("value");

      if (!value) {
        throw new Error("Locale code is required.");
      }

      const locale = await service.getByCode(value);

      return ok(c, { locale });
    }),
);

localeRoutes.get(
  "/country/:countryCode",
  async (c) =>
    execute(c, async () => {
      const service = new LocaleService(
        new LocaleRepository(c.env.DB),
      );

      const locales = await service.listByCountry(
        c.req.param("countryCode"),
      );

      return ok(c, { locales });
    }),
);