import { Hono } from "hono";
import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import { PartyAccountingProfileService } from "../services/partyAccountingProfile.service";
import type { PartyAccountingProfileStatus } from "../types/partyAccountingProfile.types";
import {
  validateCreatePartyAccountingProfileDto,
  validateUpdatePartyAccountingProfileDto,
} from "../validators/partyAccountingProfile.validators";

type Bindings = { DB: D1Database };
type Variables = { tenantId?: string; userId?: string };

export const partyAccountingProfileRoutes = new Hono<{
  Bindings: Bindings;
  Variables: Variables;
}>();

const handler = new (class extends BaseFinanceRoute {})();

function readStatus(value: string | undefined): PartyAccountingProfileStatus | undefined {
  if (!value) return undefined;
  if (value !== "ACTIVE" && value !== "INACTIVE") {
    throw new FinanceValidationError({ status: "Must be ACTIVE or INACTIVE." });
  }
  return value;
}

function readExpectedVersion(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new FinanceValidationError({ expectedVersion: "expectedVersion query parameter must be a positive integer." });
  }
  return parsed;
}

partyAccountingProfileRoutes.get("/", async (c) =>
  handler.execute(async () => {
    const service = new PartyAccountingProfileService(c.env.DB);
    const profiles = await service.list(
      handler.tenantCode(c),
      handler.organizationId(c),
      readStatus(c.req.query("status")),
    );
    return handler.ok({ profiles });
  }),
);

partyAccountingProfileRoutes.get("/by-party/:partyId", async (c) =>
  handler.execute(async () => {
    const service = new PartyAccountingProfileService(c.env.DB);
    const profile = await service.getByPartyId(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "partyId"),
    );
    return handler.ok({ profile });
  }),
);

partyAccountingProfileRoutes.get("/:profileId", async (c) =>
  handler.execute(async () => {
    const service = new PartyAccountingProfileService(c.env.DB);
    const profile = await service.getById(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "profileId"),
    );
    return handler.ok({ profile });
  }),
);

partyAccountingProfileRoutes.post("/", async (c) =>
  handler.execute(async () => {
    const service = new PartyAccountingProfileService(c.env.DB);
    const profile = await service.create(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.userId(c),
      validateCreatePartyAccountingProfileDto(await handler.json(c)),
    );
    return handler.created({ profile });
  }),
);

partyAccountingProfileRoutes.put("/:profileId", async (c) =>
  handler.execute(async () => {
    const service = new PartyAccountingProfileService(c.env.DB);
    const profile = await service.update(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "profileId"),
      handler.userId(c),
      validateUpdatePartyAccountingProfileDto(await handler.json(c)),
    );
    return handler.ok({ profile });
  }),
);

partyAccountingProfileRoutes.delete("/:profileId", async (c) =>
  handler.execute(async () => {
    const service = new PartyAccountingProfileService(c.env.DB);
    await service.archive(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "profileId"),
      readExpectedVersion(c.req.query("expectedVersion")),
      handler.userId(c),
    );
    return handler.deleted();
  }),
);
