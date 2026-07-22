import { Hono } from "hono";

import { BaseFinanceRoute } from "../../shared/base/BaseFinanceRoute";
import { FinanceValidationError } from "../../shared/exceptions/FinanceValidationError";

import {
  PaymentMethodsService,
} from "../services/paymentMethods.service";

import type {
  PaymentMethodDirection,
  PaymentMethodFamily,
  PaymentMethodStatus,
} from "../types/paymentMethods.types";

import {
  validateCreatePaymentMethodDto,
  validateUpdatePaymentMethodDto,
} from "../validators/paymentMethods.validators";

type Bindings = {
  DB: D1Database;
};

type Variables = {
  tenantId?: string;
  userId?: string;
};

export const paymentMethodsRoutes = new Hono<{
  Bindings: Bindings;
  Variables: Variables;
}>();

const handler = new (class extends BaseFinanceRoute {})();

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

function readExpectedVersion(
  value: string | undefined,
): number {
  const parsed = Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed < 1
  ) {
    throw new FinanceValidationError({
      expectedVersion:
        "Must be a positive integer.",
    });
  }

  return parsed;
}

const STATUSES: readonly PaymentMethodStatus[] = [
  "ACTIVE",
  "INACTIVE",
];

const FAMILIES: readonly PaymentMethodFamily[] = [
  "CASH",
  "BANK_TRANSFER",
  "CHEQUE",
  "CARD",
  "UPI",
  "DIRECT_DEBIT",
  "WALLET",
  "CLEARING",
  "OTHER",
];

const DIRECTIONS: readonly PaymentMethodDirection[] = [
  "INBOUND",
  "OUTBOUND",
  "BOTH",
];

paymentMethodsRoutes.get("/", async (c) =>
  handler.execute(async () =>
    handler.ok({
      paymentMethods:
        await new PaymentMethodsService(
          c.env.DB,
        ).list(
          handler.tenantCode(c),
          handler.organizationId(c),
          {
            status: optionalEnum(
              c.req.query("status"),
              "status",
              STATUSES,
            ),
            methodFamily: optionalEnum(
              c.req.query("methodFamily"),
              "methodFamily",
              FAMILIES,
            ),
            direction: optionalEnum(
              c.req.query("direction"),
              "direction",
              DIRECTIONS,
            ),
          },
        ),
    }),
  ),
);

paymentMethodsRoutes.get(
  "/:paymentMethodId",
  async (c) =>
    handler.execute(async () =>
      handler.ok({
        paymentMethod:
          await new PaymentMethodsService(
            c.env.DB,
          ).getById(
            handler.tenantCode(c),
            handler.organizationId(c),
            handler.pathId(
              c,
              "paymentMethodId",
            ),
          ),
      }),
    ),
);

paymentMethodsRoutes.post("/", async (c) =>
  handler.execute(async () =>
    handler.created({
      paymentMethod:
        await new PaymentMethodsService(
          c.env.DB,
        ).create(
          handler.tenantCode(c),
          handler.organizationId(c),
          handler.userId(c),
          validateCreatePaymentMethodDto(
            await handler.json(c),
          ),
        ),
    }),
  ),
);

paymentMethodsRoutes.put(
  "/:paymentMethodId",
  async (c) =>
    handler.execute(async () =>
      handler.ok({
        paymentMethod:
          await new PaymentMethodsService(
            c.env.DB,
          ).update(
            handler.tenantCode(c),
            handler.organizationId(c),
            handler.pathId(
              c,
              "paymentMethodId",
            ),
            handler.userId(c),
            validateUpdatePaymentMethodDto(
              await handler.json(c),
            ),
          ),
      }),
    ),
);

paymentMethodsRoutes.delete(
  "/:paymentMethodId",
  async (c) =>
    handler.execute(async () => {
      await new PaymentMethodsService(
        c.env.DB,
      ).archive(
        handler.tenantCode(c),
        handler.organizationId(c),
        handler.pathId(
          c,
          "paymentMethodId",
        ),
        readExpectedVersion(
          c.req.query(
            "expectedVersion",
          ),
        ),
        handler.userId(c),
      );

      return handler.deleted();
    }),
);
