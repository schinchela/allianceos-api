import { Hono } from "hono";
import { CommitteesService } from "./committees.service";

type Bindings = {
  DB: D1Database;
};

const committeesRoutes = new Hono<{ Bindings: Bindings }>();

function associationId(c: any) {
  return c.get("associationId") || c.get("tenantId") || c.req.header("x-tenant-id");
}

/* ---------------- COMMITTEES ---------------- */

committeesRoutes.get("/", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.list(associationId(c));

  return c.json({ success: true, data: result.results || [] });
});

committeesRoutes.get("/members", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.members();

  return c.json({ success: true, data: result.results || [] });
});

committeesRoutes.post("/", async (c) => {
  const body = await c.req.json();
  const service = new CommitteesService(c.env.DB);
  const result = await service.create(associationId(c), body);

  return c.json({ success: true, data: result });
});

committeesRoutes.put("/:id", async (c) => {
  const body = await c.req.json();
  const service = new CommitteesService(c.env.DB);
  const result = await service.update(associationId(c), c.req.param("id"), body);

  return c.json({ success: true, data: result });
});

committeesRoutes.delete("/:id", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.remove(associationId(c), c.req.param("id"));

  return c.json({ success: true, data: result });
});

/* ---------------- COMMITTEE MEMBERS ---------------- */

committeesRoutes.get("/:id/members", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.listCommitteeMembers(
    associationId(c),
    c.req.param("id")
  );

  return c.json({ success: true, data: result.results || [] });
});

committeesRoutes.post("/:id/members", async (c) => {
  const body = await c.req.json();
  const service = new CommitteesService(c.env.DB);
  const result = await service.addCommitteeMember(
    associationId(c),
    c.req.param("id"),
    body
  );

  return c.json({ success: true, data: result });
});

committeesRoutes.put("/:id/members/:memberId", async (c) => {
  const body = await c.req.json();
  const service = new CommitteesService(c.env.DB);
  const result = await service.updateCommitteeMember(
    associationId(c),
    c.req.param("id"),
    c.req.param("memberId"),
    body
  );

  return c.json({ success: true, data: result });
});

committeesRoutes.delete("/:id/members/:memberId", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.removeCommitteeMember(
    associationId(c),
    c.req.param("id"),
    c.req.param("memberId")
  );

  return c.json({ success: true, data: result });
});

/* ---------------- RESOLUTIONS ---------------- */

committeesRoutes.get("/:id/resolutions", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.listResolutions(
    associationId(c),
    c.req.param("id")
  );

  return c.json({ success: true, data: result.results || [] });
});

committeesRoutes.post("/:id/resolutions", async (c) => {
  const body = await c.req.json();
  const service = new CommitteesService(c.env.DB);
  const result = await service.addResolution(
    associationId(c),
    c.req.param("id"),
    body
  );

  return c.json({ success: true, data: result });
});

committeesRoutes.put("/:id/resolutions/:resolutionId", async (c) => {
  const body = await c.req.json();
  const service = new CommitteesService(c.env.DB);
  const result = await service.updateResolution(
    associationId(c),
    c.req.param("id"),
    c.req.param("resolutionId"),
    body
  );

  return c.json({ success: true, data: result });
});

committeesRoutes.delete("/:id/resolutions/:resolutionId", async (c) => {
  const service = new CommitteesService(c.env.DB);
  const result = await service.removeResolution(
    associationId(c),
    c.req.param("id"),
    c.req.param("resolutionId")
  );

  return c.json({ success: true, data: result });
});

export default committeesRoutes;