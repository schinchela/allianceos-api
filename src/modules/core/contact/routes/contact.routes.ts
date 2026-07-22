import { Hono } from "hono";

import {
  created,
  execute,
  getRequestContext,
  ok,
} from "../../../shared/http";

import { ContactRepository } from "../repository/contact.repository";
import { ContactService } from "../services/contact.service";

import {
  validateCreateContactDto,
  validateUpdateContactDto,
} from "../validators/contact.validator";

type Bindings = {
  DB: D1Database;
};

export const contactRoutes = new Hono<{
  Bindings: Bindings;
}>();

contactRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ContactService(new ContactRepository(c.env.DB));

      const contacts = await service.list(ctx.tenantId);

      return ok(c, { contacts });
    }),
);

contactRoutes.get(
  "/owner/:ownerType/:ownerId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ContactService(new ContactRepository(c.env.DB));

      const contacts = await service.listByOwner(
        ctx.tenantId,
        c.req.param("ownerType").toUpperCase(),
        c.req.param("ownerId"),
      );

      return ok(c, { contacts });
    }),
);

contactRoutes.get(
  "/:contactId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ContactService(new ContactRepository(c.env.DB));

      const contact = await service.get(
        ctx.tenantId,
        c.req.param("contactId"),
      );

      return ok(c, { contact });
    }),
);

contactRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ContactService(new ContactRepository(c.env.DB));

      const dto = validateCreateContactDto(await c.req.json());

      const contact = await service.create(
        ctx.tenantId,
        ctx.userId,
        dto,
      );

      return created(c, { contact });
    }),
);

contactRoutes.put(
  "/:contactId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ContactService(new ContactRepository(c.env.DB));

      const dto = validateUpdateContactDto(await c.req.json());

      const contact = await service.update(
        ctx.tenantId,
        c.req.param("contactId"),
        ctx.userId,
        dto,
      );

      return ok(c, { contact });
    }),
);

contactRoutes.delete(
  "/:contactId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new ContactService(new ContactRepository(c.env.DB));

      await service.delete(
        ctx.tenantId,
        c.req.param("contactId"),
      );

      return ok(c, { deleted: true });
    }),
);