import { Hono } from "hono";
import { ok, fail } from "../../shared/responses/apiResponse";
import { verifyToken } from "../../shared/auth/token";
import { authMiddleware } from "../../shared/middleware/authMiddleware";
import { permissionMiddleware } from "../../shared/middleware/permissionMiddleware";

type Bindings = {
  DB: D1Database;
  JWT_SECRET: string;
};

const memberSegmentsRoutes = new Hono<{ Bindings: Bindings }>();

async function getAuth(c: any) {
  const authHeader = c.req.header("Authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.substring(7);
  return verifyToken(token, c.env.JWT_SECRET);
}

memberSegmentsRoutes.get(
  "/",
  authMiddleware,
  permissionMiddleware("membership.view"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const result = await c.env.DB
      .prepare(
        `
        SELECT *
        FROM company_segments
        WHERE association_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(auth.associationId)
      .all();

    return c.json(ok(result.results ?? []));
  }
);

memberSegmentsRoutes.post(
  "/",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const body = await c.req.json<any>();

    if (!body.segment_name) {
      return c.json(fail("Segment name is required"), 400);
    }

    const id = `seg_${crypto.randomUUID()}`;

    await c.env.DB
      .prepare(
        `
        INSERT INTO company_segments (
          id,
          association_id,
          segment_name,
          description,
          filter_json,
          is_dynamic,
          status,
          created_by_user_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        auth.associationId,
        body.segment_name,
        body.description || null,
        JSON.stringify(body.filter_json || {}),
        Number(body.is_dynamic ?? 1),
        body.status || "ACTIVE",
        auth.sub || null
      )
      .run();

    return c.json(ok({ id }), 201);
  }
);

memberSegmentsRoutes.put(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const id = c.req.param("id");

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    const body = await c.req.json<any>();

    await c.env.DB
      .prepare(
        `
        UPDATE company_segments
        SET
          segment_name = ?,
          description = ?,
          filter_json = ?,
          is_dynamic = ?,
          status = ?,
          updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        body.segment_name,
        body.description || null,
        JSON.stringify(body.filter_json || {}),
        Number(body.is_dynamic ?? 1),
        body.status || "ACTIVE",
        id,
        auth.associationId
      )
      .run();

    return c.json(ok({ id }));
  }
);

memberSegmentsRoutes.delete(
  "/:id",
  authMiddleware,
  permissionMiddleware("membership.manage"),
  async (c) => {
    const auth = await getAuth(c);
    const id = c.req.param("id");

    if (!auth?.associationId) {
      return c.json(fail("Association context is required"), 400);
    }

    await c.env.DB
      .prepare(
        `
        DELETE FROM company_segments
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, auth.associationId)
      .run();

    return c.json(ok({ id }));
  }
);

export default memberSegmentsRoutes;