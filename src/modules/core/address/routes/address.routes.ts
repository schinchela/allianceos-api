import { Hono } from "hono";

import {
  created,
  execute,
  getRequestContext,
  ok,
} from "../../../shared/http";

import { AddressRepository } from "../repository/address.repository";
import { AddressService } from "../services/address.service";

import {
  validateCreateAddressDto,
  validateUpdateAddressDto,
} from "../validators/address.validator";

type Bindings = {
  DB: D1Database;
};

export const addressRoutes = new Hono<{
  Bindings: Bindings;
}>();

addressRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new AddressService(new AddressRepository(c.env.DB));

      const addresses = await service.list(ctx.tenantId);

      return ok(c, { addresses });
    }),
);

addressRoutes.get(
  "/owner/:ownerType/:ownerId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new AddressService(new AddressRepository(c.env.DB));

      const addresses = await service.listByOwner(
        ctx.tenantId,
        c.req.param("ownerType").toUpperCase(),
        c.req.param("ownerId"),
      );

      return ok(c, { addresses });
    }),
);

addressRoutes.get(
  "/:addressId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new AddressService(new AddressRepository(c.env.DB));

      const address = await service.get(
        ctx.tenantId,
        c.req.param("addressId"),
      );

      return ok(c, { address });
    }),
);

addressRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new AddressService(new AddressRepository(c.env.DB));

      const dto = validateCreateAddressDto(await c.req.json());

      const address = await service.create(
        ctx.tenantId,
        ctx.userId,
        dto,
      );

      return created(c, { address });
    }),
);

addressRoutes.put(
  "/:addressId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new AddressService(new AddressRepository(c.env.DB));

      const dto = validateUpdateAddressDto(await c.req.json());

      const address = await service.update(
        ctx.tenantId,
        c.req.param("addressId"),
        ctx.userId,
        dto,
      );

      return ok(c, { address });
    }),
);

addressRoutes.delete(
  "/:addressId",
  async (c) =>
    execute(c, async () => {
      const ctx = getRequestContext(c);
      const service = new AddressService(new AddressRepository(c.env.DB));

      await service.delete(
        ctx.tenantId,
        c.req.param("addressId"),
      );

      return ok(c, { deleted: true });
    }),
);