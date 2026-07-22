import { Hono } from "hono";
import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";
import { ChargeAdjustmentTypesService } from "../services/chargeAdjustmentTypes.service";
import type {
  ChargeAdjustmentEffect,
  ChargeAdjustmentStatus,
} from "../types/chargeAdjustmentTypes.types";
import {
  validateCreateChargeAdjustmentTypeDto,
  validateUpdateChargeAdjustmentTypeDto,
} from "../validators/chargeAdjustmentTypes.validators";

type Bindings = { DB: D1Database };
type Variables = { tenantId?: string; userId?: string };

export const chargeAdjustmentTypesRoutes = new Hono<{
  Bindings: Bindings;
  Variables: Variables;
}>();

const handler = new (class extends BaseFinanceRoute {})();
const STATUSES: readonly ChargeAdjustmentStatus[] = ["ACTIVE", "INACTIVE"];
const EFFECTS: readonly ChargeAdjustmentEffect[] = ["ADDITION", "DEDUCTION"];

function optionalEnum<T extends string>(
  value: string | undefined,
  field: string,
  allowed: readonly T[],
): T | undefined {
  if (!value) return undefined;
  const normalized = value.trim().toUpperCase();
  if (!allowed.includes(normalized as T)) {
    throw new FinanceValidationError({
      [field]: `Must be ${allowed.join(", ")}.`,
    });
  }
  return normalized as T;
}

function expectedVersion(value: string | undefined): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new FinanceValidationError({
      expectedVersion: "Must be a positive integer.",
    });
  }
  return parsed;
}

chargeAdjustmentTypesRoutes.get("/", async (c) =>
  handler.execute(async () =>
    handler.ok({
      chargeAdjustmentTypes: await new ChargeAdjustmentTypesService(c.env.DB).list(
        handler.tenantCode(c),
        handler.organizationId(c),
        {
          status: optionalEnum(c.req.query("status"), "status", STATUSES),
          effect: optionalEnum(c.req.query("effect"), "effect", EFFECTS),
          transactionType: c.req.query("transactionType")?.trim().toUpperCase(),
        },
      ),
    }),
  ),
);

chargeAdjustmentTypesRoutes.get("/:chargeAdjustmentTypeId", async (c) =>
  handler.execute(async () =>
    handler.ok({
      chargeAdjustmentType: await new ChargeAdjustmentTypesService(c.env.DB).getById(
        handler.tenantCode(c),
        handler.organizationId(c),
        handler.pathId(c, "chargeAdjustmentTypeId"),
      ),
    }),
  ),
);

chargeAdjustmentTypesRoutes.post("/", async (c) =>
  handler.execute(async () =>
    handler.created({
      chargeAdjustmentType: await new ChargeAdjustmentTypesService(c.env.DB).create(
        handler.tenantCode(c),
        handler.organizationId(c),
        handler.userId(c),
        validateCreateChargeAdjustmentTypeDto(await handler.json(c)),
      ),
    }),
  ),
);

chargeAdjustmentTypesRoutes.put("/:chargeAdjustmentTypeId", async (c) =>
  handler.execute(async () =>
    handler.ok({
      chargeAdjustmentType: await new ChargeAdjustmentTypesService(c.env.DB).update(
        handler.tenantCode(c),
        handler.organizationId(c),
        handler.pathId(c, "chargeAdjustmentTypeId"),
        handler.userId(c),
        validateUpdateChargeAdjustmentTypeDto(await handler.json(c)),
      ),
    }),
  ),
);

chargeAdjustmentTypesRoutes.delete("/:chargeAdjustmentTypeId", async (c) =>
  handler.execute(async () => {
    await new ChargeAdjustmentTypesService(c.env.DB).archive(
      handler.tenantCode(c),
      handler.organizationId(c),
      handler.pathId(c, "chargeAdjustmentTypeId"),
      expectedVersion(c.req.query("expectedVersion")),
      handler.userId(c),
    );
    return handler.deleted();
  }),
);
