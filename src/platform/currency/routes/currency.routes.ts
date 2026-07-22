import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../shared/http";

import { CurrencyRepository } from "../repository/currency.repository";
import { CurrencyService } from "../services/currency.service";

type Bindings = {
  DB: D1Database;
};

export const currencyRoutes = new Hono<{
  Bindings: Bindings;
}>();

currencyRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const service = new CurrencyService(
        new CurrencyRepository(c.env.DB),
      );

      const currencies = await service.listActive();

      return ok(c, { currencies });
    }),
);

currencyRoutes.get(
  "/:currencyCode",
  async (c) =>
    execute(c, async () => {
      const service = new CurrencyService(
        new CurrencyRepository(c.env.DB),
      );

      const currency = await service.getByCode(
        c.req.param("currencyCode"),
      );

      return ok(c, { currency });
    }),
);

currencyRoutes.get(
  "/country/:countryCode",
  async (c) =>
    execute(c, async () => {
      const service = new CurrencyService(
        new CurrencyRepository(c.env.DB),
      );

      const currencies = await service.listByCountry(
        c.req.param("countryCode"),
      );

      return ok(c, { currencies });
    }),
);

