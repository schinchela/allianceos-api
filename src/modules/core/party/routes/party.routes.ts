import { Hono } from "hono";

import {
  created,
  execute,
  getRequestContext,
  ok,
} from "../../../shared/http";

import {
  ValidationError,
} from "../../../shared/http/httpError";

import type {
  PartyStatus,
} from "../entities/party.entity";

import {
  PartyService,
} from "../services/party.service";

import {
  validateCreatePartyDto,
  validatePartyListQuery,
  validateUpdatePartyDto,
} from "../validators/party.validator";

type Bindings = {
  DB: D1Database;
};

interface VersionRequestBody {
  version?: unknown;
}

interface StatusRequestBody {
  version?: unknown;
  status?: unknown;
}

const OPERATIONAL_PARTY_STATUSES = [
  "ACTIVE",
  "INACTIVE",
  "BLOCKED",
] as const satisfies readonly PartyStatus[];

export const partyRoutes = new Hono<{
  Bindings: Bindings;
}>();

function parsePositiveVersion(
  value: unknown,
): number {
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string" &&
          value.trim()
        ? Number(value)
        : Number.NaN;

  if (
    !Number.isInteger(parsed) ||
    parsed <= 0
  ) {
    throw new ValidationError(
      "Version must be a positive whole number.",
      {
        code:
          "PARTY_VERSION_INVALID",
        details: {
          field: "version",
        },
      },
    );
  }

  return parsed;
}

function parseReferenceLimit(
  value: string | undefined,
): number {
  if (
    value === undefined ||
    value.trim() === ""
  ) {
    return 25;
  }

  const parsed = Number(value);

  if (
    !Number.isInteger(parsed) ||
    parsed < 1 ||
    parsed > 100
  ) {
    throw new ValidationError(
      "Reference limit must be a whole number between 1 and 100.",
      {
        code:
          "PARTY_REFERENCE_LIMIT_INVALID",
        details: {
          field: "limit",
        },
      },
    );
  }

  return parsed;
}

function parseOperationalStatus(
  value: unknown,
): Exclude<
  PartyStatus,
  "ARCHIVED"
> {
  if (
    typeof value !== "string"
  ) {
    throw new ValidationError(
      "Party status is required.",
      {
        code:
          "PARTY_STATUS_REQUIRED",
        details: {
          field: "status",
        },
      },
    );
  }

  const normalized =
    value.trim().toUpperCase();

  if (
    !OPERATIONAL_PARTY_STATUSES.includes(
      normalized as Exclude<
        PartyStatus,
        "ARCHIVED"
      >,
    )
  ) {
    throw new ValidationError(
      `Party status must be one of: ${OPERATIONAL_PARTY_STATUSES.join(
        ", ",
      )}.`,
      {
        code:
          "PARTY_STATUS_INVALID",
        details: {
          field: "status",
        },
      },
    );
  }

  return normalized as Exclude<
    PartyStatus,
    "ARCHIVED"
  >;
}

async function readJsonObject(
  c: Parameters<
    typeof getRequestContext
  >[0],
): Promise<Record<string, unknown>> {
  let body: unknown;

  try {
    body = await c.req.json();
  } catch {
    throw new ValidationError(
      "The request body must contain valid JSON.",
      {
        code:
          "REQUEST_JSON_INVALID",
      },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    throw new ValidationError(
      "The request body must be a JSON object.",
      {
        code:
          "REQUEST_BODY_INVALID",
      },
    );
  }

  return body as Record<
    string,
    unknown
  >;
}

/*
 * GET /core/party
 *
 * Supported query parameters:
 * - search
 * - status or statuses
 * - partyKind or partyKinds
 * - sortBy
 * - sortDirection
 * - page
 * - pageSize
 */
partyRoutes.get(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const query =
        validatePartyListQuery({
          search:
            c.req.query("search"),

          status:
            c.req.query("status"),

          statuses:
            c.req.query("statuses"),

          partyKind:
            c.req.query(
              "partyKind",
            ),

          partyKinds:
            c.req.query(
              "partyKinds",
            ),

          sortBy:
            c.req.query("sortBy"),

          sortDirection:
            c.req.query(
              "sortDirection",
            ),

          page:
            c.req.query("page"),

          pageSize:
            c.req.query(
              "pageSize",
            ),
        });

      const service =
        new PartyService(c.env.DB);

      const result =
        await service.list(
          ctx.tenantId,
          query,
        );

      return ok(c, result);
    }),
);

/*
 * GET /core/party/references
 *
 * Active-party lookup for shared pickers.
 */
partyRoutes.get(
  "/references",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const search =
        c.req
          .query("search")
          ?.trim() || null;

      if (
        search &&
        search.length > 200
      ) {
        throw new ValidationError(
          "Reference search text must not exceed 200 characters.",
          {
            code:
              "PARTY_REFERENCE_SEARCH_INVALID",
            details: {
              field: "search",
            },
          },
        );
      }

      const limit =
        parseReferenceLimit(
          c.req.query("limit"),
        );

      const service =
        new PartyService(c.env.DB);

      const parties =
        await service.listActiveReferences(
          ctx.tenantId,
          {
            search,
            limit,
          },
        );

      return ok(c, {
        parties,
      });
    }),
);

/*
 * POST /core/party
 */
partyRoutes.post(
  "/",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const service =
        new PartyService(c.env.DB);

      const body =
        await readJsonObject(c);

      const dto =
        validateCreatePartyDto(
          body,
        );

      const party =
        await service.create({
          id: `pty_${crypto.randomUUID()}`,
          tenantId: ctx.tenantId,
          dto,
          userId: ctx.userId,
          now: ctx.now,
        });

      return created(c, {
        party,
      });
    }),
);

/*
 * GET /core/party/:partyId
 */
partyRoutes.get(
  "/:partyId",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const service =
        new PartyService(c.env.DB);

      const party =
        await service.getById(
          ctx.tenantId,
          c.req.param("partyId"),
        );

      return ok(c, {
        party,
      });
    }),
);

/*
 * GET /core/party/:partyId/dependencies
 */
partyRoutes.get(
  "/:partyId/dependencies",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const service =
        new PartyService(c.env.DB);

      const dependencies =
        await service.getDependencyCounts(
          ctx.tenantId,
          c.req.param("partyId"),
        );

      return ok(c, {
        dependencies,
      });
    }),
);

/*
 * PUT /core/party/:partyId
 *
 * The body must contain version and at least
 * one field to update.
 */
partyRoutes.put(
  "/:partyId",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const service =
        new PartyService(c.env.DB);

      const body =
        await readJsonObject(c);

      const dto =
        validateUpdatePartyDto(
          body,
        );

      const party =
        await service.update({
          tenantId: ctx.tenantId,
          id: c.req.param(
            "partyId",
          ),
          dto,
          userId: ctx.userId,
          now: ctx.now,
        });

      return ok(c, {
        party,
      });
    }),
);

/*
 * PATCH /core/party/:partyId/status
 *
 * Body:
 * {
 *   "version": 1,
 *   "status": "ACTIVE" | "INACTIVE" | "BLOCKED"
 * }
 */
partyRoutes.patch(
  "/:partyId/status",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const body =
        (await readJsonObject(
          c,
        )) as StatusRequestBody;

      const version =
        parsePositiveVersion(
          body.version,
        );

      const status =
        parseOperationalStatus(
          body.status,
        );

      const service =
        new PartyService(c.env.DB);

      const party =
        await service.changeStatus({
          tenantId: ctx.tenantId,
          id: c.req.param(
            "partyId",
          ),
          version,
          status,
          userId: ctx.userId,
          now: ctx.now,
        });

      return ok(c, {
        party,
      });
    }),
);

/*
 * POST /core/party/:partyId/archive
 *
 * Preferred explicit archival endpoint.
 *
 * Body:
 * {
 *   "version": 1
 * }
 */
partyRoutes.post(
  "/:partyId/archive",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const body =
        (await readJsonObject(
          c,
        )) as VersionRequestBody;

      const version =
        parsePositiveVersion(
          body.version,
        );

      const service =
        new PartyService(c.env.DB);

      const result =
        await service.archive({
          tenantId: ctx.tenantId,
          id: c.req.param(
            "partyId",
          ),
          version,
          userId: ctx.userId,
          now: ctx.now,
        });

      return ok(c, {
        archived: true,
        party: result.party,
        dependencies:
          result.dependencies,
      });
    }),
);

/*
 * DELETE /core/party/:partyId
 *
 * Backward-compatible alias for archival.
 *
 * Preferred call:
 * DELETE /core/party/:partyId?version=1
 *
 * For older callers that omit version, the route
 * reads the current record and archives its current
 * version. No physical deletion is performed.
 */
partyRoutes.delete(
  "/:partyId",
  async (c) =>
    execute(c, async () => {
      const ctx =
        getRequestContext(c);

      const service =
        new PartyService(c.env.DB);

      const partyId =
        c.req.param("partyId");

      const suppliedVersion =
        c.req.query("version");

      const version =
        suppliedVersion
          ? parsePositiveVersion(
              suppliedVersion,
            )
          : (
              await service.getById(
                ctx.tenantId,
                partyId,
              )
            ).version;

      const result =
        await service.archive({
          tenantId: ctx.tenantId,
          id: partyId,
          version,
          userId: ctx.userId,
          now: ctx.now,
        });

      return ok(c, {
        deleted: false,
        archived: true,
        party: result.party,
        dependencies:
          result.dependencies,
      });
    }),
);