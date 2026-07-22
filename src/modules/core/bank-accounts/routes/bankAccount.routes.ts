import { Hono } from "hono";

import {
  execute,
  getRequestContext,
  ok,
} from "../../../../shared/http";

import {
  ValidationError,
} from "../../../shared/http/httpError";

import type {
  BankAccountStatus,
  BankAccountType,
  CoreOwnerType,
} from "../entities/bankAccount.entity";

import {
  BankAccountRepository,
} from "../repository/bankAccount.repository";

import {
  BankAccountService,
} from "../services/bankAccount.service";

type Bindings = {
  DB: D1Database;
};

type InputRecord =
  Record<string, unknown>;

const OWNER_TYPES = [
  "ASSOCIATION",
  "PARTY",
  "COMPANY",
  "BRANCH",
  "EMPLOYEE",
  "MEMBER",
  "CUSTOMER",
  "VENDOR",
  "PROJECT",
  "WAREHOUSE",
  "ASSET",
] as const satisfies readonly CoreOwnerType[];

const ACCOUNT_TYPES = [
  "CURRENT",
  "SAVINGS",
  "CASH_CREDIT",
  "OVERDRAFT",
  "LOAN",
  "OTHER",
] as const satisfies readonly BankAccountType[];

const STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
] as const satisfies readonly BankAccountStatus[];

export const bankAccountRoutes =
  new Hono<{
    Bindings: Bindings;
  }>();

function createService(
  db: D1Database,
): BankAccountService {
  return new BankAccountService(
    new BankAccountRepository(db),
  );
}

function isInputRecord(
  input: unknown,
): input is InputRecord {
  return (
    typeof input === "object" &&
    input !== null &&
    !Array.isArray(input)
  );
}

async function readJsonObject(
  request: {
    json: () => Promise<unknown>;
  },
): Promise<InputRecord> {
  let input: unknown;

  try {
    input = await request.json();
  } catch (error) {
    throw new ValidationError(
      "The request body must contain valid JSON.",
      {
        code:
          "INVALID_JSON_BODY",
        cause: error,
      },
    );
  }

  if (!isInputRecord(input)) {
    throw new ValidationError(
      "The request body must be a JSON object.",
      {
        code:
          "INVALID_REQUEST_BODY",
      },
    );
  }

  return input;
}

function requireString(
  value: unknown,
  field: string,
  label: string,
  maxLength = 300,
): string {
  if (typeof value !== "string") {
    throw new ValidationError(
      `${label} is required.`,
      {
        details: {
          field,
        },
      },
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    throw new ValidationError(
      `${label} is required.`,
      {
        details: {
          field,
        },
      },
    );
  }

  if (
    normalized.length > maxLength
  ) {
    throw new ValidationError(
      `${label} must not exceed ${maxLength} characters.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return normalized;
}

function optionalString(
  value: unknown,
  field: string,
  label: string,
  maxLength = 300,
): string | null {
  if (
    value === undefined ||
    value === null
  ) {
    return null;
  }

  if (typeof value !== "string") {
    throw new ValidationError(
      `${label} must be a string or null.`,
      {
        details: {
          field,
        },
      },
    );
  }

  const normalized = value.trim();

  if (!normalized) {
    return null;
  }

  if (
    normalized.length > maxLength
  ) {
    throw new ValidationError(
      `${label} must not exceed ${maxLength} characters.`,
      {
        details: {
          field,
        },
      },
    );
  }

  return normalized;
}

function parseOwnerType(
  value: unknown,
): CoreOwnerType {
  if (
    typeof value !== "string" ||
    !OWNER_TYPES.includes(
      value
        .trim()
        .toUpperCase() as CoreOwnerType,
    )
  ) {
    throw new ValidationError(
      `Owner type must be one of: ${OWNER_TYPES.join(
        ", ",
      )}.`,
      {
        details: {
          field: "ownerType",
        },
      },
    );
  }

  return value
    .trim()
    .toUpperCase() as CoreOwnerType;
}

function parseAccountType(
  value: unknown,
): BankAccountType {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return "CURRENT";
  }

  if (
    typeof value !== "string" ||
    !ACCOUNT_TYPES.includes(
      value
        .trim()
        .toUpperCase() as BankAccountType,
    )
  ) {
    throw new ValidationError(
      `Account type must be one of: ${ACCOUNT_TYPES.join(
        ", ",
      )}.`,
      {
        details: {
          field: "accountType",
        },
      },
    );
  }

  return value
    .trim()
    .toUpperCase() as BankAccountType;
}

function parseStatus(
  value: unknown,
): BankAccountStatus {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
    return "ACTIVE";
  }

  if (
    typeof value !== "string" ||
    !STATUSES.includes(
      value
        .trim()
        .toUpperCase() as BankAccountStatus,
    )
  ) {
    throw new ValidationError(
      `Status must be one of: ${STATUSES.join(
        ", ",
      )}.`,
      {
        details: {
          field: "status",
        },
      },
    );
  }

  return value
    .trim()
    .toUpperCase() as BankAccountStatus;
}

function parseBoolean(
  value: unknown,
  field: string,
): boolean {
  if (value === undefined) {
    return false;
  }

  if (typeof value === "boolean") {
    return value;
  }

  throw new ValidationError(
    `${field} must be true or false.`,
    {
      details: {
        field,
      },
    },
  );
}

function parseCurrencyCode(
  value: unknown,
): string {
  const currencyCode =
    value === undefined ||
    value === null ||
    value === ""
      ? "INR"
      : requireString(
          value,
          "currencyCode",
          "Currency code",
          3,
        ).toUpperCase();

  if (
    !/^[A-Z]{3}$/.test(
      currencyCode,
    )
  ) {
    throw new ValidationError(
      "Currency code must contain exactly three letters.",
      {
        details: {
          field: "currencyCode",
        },
      },
    );
  }

  return currencyCode;
}

function parseOwnerQuery(
  ownerTypeValue: string | undefined,
  ownerIdValue: string | undefined,
): {
  ownerType: CoreOwnerType;
  ownerId: string;
} {
  return {
    ownerType:
      parseOwnerType(
        ownerTypeValue,
      ),

    ownerId:
      requireString(
        ownerIdValue,
        "ownerId",
        "Owner ID",
        200,
      ),
  };
}

bankAccountRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const owner =
        parseOwnerQuery(
          c.req.query(
            "ownerType",
          ),
          c.req.query("ownerId"),
        );

      const bankAccounts =
        await createService(
          c.env.DB,
        ).list(
          ctx.tenantId,
          owner.ownerType,
          owner.ownerId,
        );

      return ok(c, {
        bankAccounts,
      });
    }),
);

bankAccountRoutes.get(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const bankAccount =
        await createService(
          c.env.DB,
        ).getById(
          ctx.tenantId,
          requireString(
            c.req.param("id"),
            "id",
            "Bank account ID",
            200,
          ),
        );

      return ok(c, {
        bankAccount,
      });
    }),
);

bankAccountRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const body =
        await readJsonObject(
          c.req,
        );

      const bankAccount =
        await createService(
          c.env.DB,
        ).create({
          tenantId:
            ctx.tenantId,

          ownerType:
            parseOwnerType(
              body.ownerType,
            ),

          ownerId:
            requireString(
              body.ownerId,
              "ownerId",
              "Owner ID",
              200,
            ),

          accountHolderName:
            requireString(
              body.accountHolderName,
              "accountHolderName",
              "Account holder name",
              300,
            ),

          bankName:
            requireString(
              body.bankName,
              "bankName",
              "Bank name",
              300,
            ),

          branchName:
            optionalString(
              body.branchName,
              "branchName",
              "Branch name",
              300,
            ),

          accountNumber:
            requireString(
              body.accountNumber,
              "accountNumber",
              "Account number",
              100,
            ),

          accountType:
            parseAccountType(
              body.accountType,
            ),

          ifscCode:
            optionalString(
              body.ifscCode,
              "ifscCode",
              "IFSC code",
              20,
            )?.toUpperCase() ??
            null,

          swiftCode:
            optionalString(
              body.swiftCode,
              "swiftCode",
              "SWIFT code",
              20,
            )?.toUpperCase() ??
            null,

          iban:
            optionalString(
              body.iban,
              "iban",
              "IBAN",
              50,
            )?.toUpperCase() ??
            null,

          currencyCode:
            parseCurrencyCode(
              body.currencyCode,
            ),

          isDefault:
            parseBoolean(
              body.isDefault,
              "isDefault",
            ),

          remarks:
            optionalString(
              body.remarks,
              "remarks",
              "Remarks",
              1000,
            ),

          createdBy:
            ctx.userId,
        });

      return ok(c, {
        bankAccount,
      });
    }),
);

bankAccountRoutes.put(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const body =
        await readJsonObject(
          c.req,
        );

      const bankAccount =
        await createService(
          c.env.DB,
        ).update({
          tenantId:
            ctx.tenantId,

          id:
            requireString(
              c.req.param("id"),
              "id",
              "Bank account ID",
              200,
            ),

          ownerType:
            parseOwnerType(
              body.ownerType,
            ),

          ownerId:
            requireString(
              body.ownerId,
              "ownerId",
              "Owner ID",
              200,
            ),

          accountHolderName:
            requireString(
              body.accountHolderName,
              "accountHolderName",
              "Account holder name",
              300,
            ),

          bankName:
            requireString(
              body.bankName,
              "bankName",
              "Bank name",
              300,
            ),

          branchName:
            optionalString(
              body.branchName,
              "branchName",
              "Branch name",
              300,
            ),

          accountNumber:
            requireString(
              body.accountNumber,
              "accountNumber",
              "Account number",
              100,
            ),

          accountType:
            parseAccountType(
              body.accountType,
            ),

          ifscCode:
            optionalString(
              body.ifscCode,
              "ifscCode",
              "IFSC code",
              20,
            )?.toUpperCase() ??
            null,

          swiftCode:
            optionalString(
              body.swiftCode,
              "swiftCode",
              "SWIFT code",
              20,
            )?.toUpperCase() ??
            null,

          iban:
            optionalString(
              body.iban,
              "iban",
              "IBAN",
              50,
            )?.toUpperCase() ??
            null,

          currencyCode:
            parseCurrencyCode(
              body.currencyCode,
            ),

          isDefault:
            parseBoolean(
              body.isDefault,
              "isDefault",
            ),

          remarks:
            optionalString(
              body.remarks,
              "remarks",
              "Remarks",
              1000,
            ),

          status:
            parseStatus(
              body.status,
            ),

          updatedBy:
            ctx.userId,
        });

      return ok(c, {
        bankAccount,
      });
    }),
);

bankAccountRoutes.delete(
  "/:id",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const id =
        requireString(
          c.req.param("id"),
          "id",
          "Bank account ID",
          200,
        );

      await createService(
        c.env.DB,
      ).archive(
        ctx.tenantId,
        id,
        ctx.userId,
      );

      return ok(c, {
        archived: true,
        id,
      });
    }),
);