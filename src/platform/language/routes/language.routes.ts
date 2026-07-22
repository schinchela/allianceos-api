import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../shared/http";

import { LanguageRepository } from "../repository/language.repository";
import { LanguageService } from "../services/language.service";

type Bindings = {
  DB: D1Database;
};

export const languageRoutes = new Hono<{
  Bindings: Bindings;
}>();

languageRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const service = new LanguageService(
        new LanguageRepository(c.env.DB),
      );

      const languages = await service.listActive();

      return ok(c, { languages });
    }),
);

languageRoutes.get(
  "/by-code",
  async (c) =>
    execute(c, async () => {
      const service = new LanguageService(
        new LanguageRepository(c.env.DB),
      );

      const value = c.req.query("value");

      if (!value) {
        throw new Error("Language code is required.");
      }

      const language = await service.getByCode(value);

      return ok(c, { language });
    }),
);