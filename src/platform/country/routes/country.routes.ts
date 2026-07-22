import { Hono } from "hono";

import {
  execute,
  ok,
} from "../../../shared/http";

import { countryService } from "../services/country.service";

type Bindings = {
  DB: D1Database;
};

export const countryRoutes = new Hono<{
  Bindings: Bindings;
}>();

countryRoutes.get(
  "/countries",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        countries: countryService.listCountries(),
      });
    }),
);

countryRoutes.get(
  "/:countryCode",
  async (c) =>
    execute(c, async () => {
      const country = countryService.getCountry(
        c.req.param("countryCode"),
      ).country;

      return ok(c, { country });
    }),
);

countryRoutes.get(
  "/:countryCode/legal-entity-types",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        legalEntityTypes: countryService.getLegalEntityTypes(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/registration-types",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        registrationTypes: countryService.getRegistrationTypes(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/address-schema",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        addressSchema: countryService.getAddressSchema(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/currency",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        currency: countryService.getCurrency(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/phone-rules",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        phoneRules: countryService.getPhoneRules(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/postal-rules",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        postalRules: countryService.getPostalRules(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/date-format",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        dateFormat: countryService.getDateFormat(
          c.req.param("countryCode"),
        ),
      });
    }),
);

countryRoutes.get(
  "/:countryCode/financial-year",
  async (c) =>
    execute(c, async () => {
      return ok(c, {
        financialYear: countryService.getFinancialYear(
          c.req.param("countryCode"),
        ),
      });
    }),
);