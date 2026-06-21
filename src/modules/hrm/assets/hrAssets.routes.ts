import { Hono } from "hono";

import { HRAssetsService } from "./hrAssets.service";

type Bindings = {
  DB: D1Database;
};

const routes = new Hono<{ Bindings: Bindings }>();

function getAssociationId(c: any) {
  return c.get("associationId") || "assoc_utkal_chamber";
}

routes.get("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.getAssets(associationId),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to load assets" },
      },
      400
    );
  }
});

routes.get("/assignments", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.getAssignments(associationId),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to load assignments" },
      },
      400
    );
  }
});

routes.get("/employee/:employeeId", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const employeeId = c.req.param("employeeId")!;

    if (!employeeId) {
      return c.json(
        { success: false, error: { message: "Employee id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.getEmployeeAssignments(associationId, employeeId),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to load employee assets" },
      },
      400
    );
  }
});

routes.get("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id")!;

    if (!id) {
      return c.json(
        { success: false, error: { message: "Asset id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);
    const asset = await service.getAsset(id, associationId);

    if (!asset) {
      return c.json(
        { success: false, error: { message: "Asset not found" } },
        404
      );
    }

    return c.json({
      success: true,
      data: asset,
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to load asset" },
      },
      400
    );
  }
});

routes.post("/", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<any>();

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.createAsset(associationId, body),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to create asset" },
      },
      400
    );
  }
});

routes.post("/assign", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const body = await c.req.json<any>();

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.assignAsset(associationId, body),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to assign asset" },
      },
      400
    );
  }
});

routes.patch("/assignments/:id/return", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id")!;
    const body = await c.req.json<any>().catch(() => ({}));

    if (!id) {
      return c.json(
        { success: false, error: { message: "Assignment id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.closeAssignment(
        associationId,
        id,
        "RETURNED",
        body.remarks
      ),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to return asset" },
      },
      400
    );
  }
});

routes.patch("/assignments/:id/lost", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id")!;
    const body = await c.req.json<any>().catch(() => ({}));

    if (!id) {
      return c.json(
        { success: false, error: { message: "Assignment id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.closeAssignment(
        associationId,
        id,
        "LOST",
        body.remarks
      ),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to mark asset lost" },
      },
      400
    );
  }
});

routes.patch("/assignments/:id/damaged", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id")!;
    const body = await c.req.json<any>().catch(() => ({}));

    if (!id) {
      return c.json(
        { success: false, error: { message: "Assignment id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.closeAssignment(
        associationId,
        id,
        "DAMAGED",
        body.remarks
      ),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to mark asset damaged" },
      },
      400
    );
  }
});

routes.put("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id")!;
    const body = await c.req.json<any>();

    if (!id) {
      return c.json(
        { success: false, error: { message: "Asset id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.updateAsset(id, associationId, body),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to update asset" },
      },
      400
    );
  }
});

routes.delete("/:id", async (c) => {
  try {
    const associationId = getAssociationId(c);
    const id = c.req.param("id")!;

    if (!id) {
      return c.json(
        { success: false, error: { message: "Asset id is required" } },
        400
      );
    }

    const service = new HRAssetsService(c.env.DB);

    return c.json({
      success: true,
      data: await service.deleteAsset(id, associationId),
    });
  } catch (error: any) {
    return c.json(
      {
        success: false,
        error: { message: error.message || "Failed to delete asset" },
      },
      400
    );
  }
});

export default routes;