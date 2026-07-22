import { Hono } from "hono";
import { financeFail, financeHandleError, financeOk } from "../../shared/responses/financeResponse";
import { IndiaGstRateRepository } from "../repositories/indiaGstRate.repository";
import { IndiaGstRateService } from "../services/indiaGstRate.service";
import {
  parseRateSearchQuery,
  validateActivationManifest,
  validateRollbackRequest,
  validateRateDeterminationInput,
} from "../validators/indiaGstRate.validator";

type Bindings = { DB: D1Database };
type Variables = { tenantId?: string; userId?: string };

export const indiaGstRateRoutes = new Hono<{ Bindings: Bindings; Variables: Variables }>();

function service(c: { env: Bindings }): IndiaGstRateService {
  return new IndiaGstRateService(new IndiaGstRateRepository(c.env.DB));
}

function requireOperator(c: any): string {
  const userId = c.get("userId") ?? c.req.header("x-user-id");
  if (!userId?.trim()) throw new Error("Authenticated operator identity is required.");
  return userId.trim();
}

indiaGstRateRoutes.post("/activations/import", async (c) => {
  try {
    const operatorId = requireOperator(c);
    const confirmation = c.req.header("x-confirm-gst-activation");
    if (confirmation !== "ACTIVATE") {
      return financeFail("GST_ACTIVATION_CONFIRMATION_REQUIRED", "Set x-confirm-gst-activation: ACTIVATE to import a statutory activation.", 400);
    }
    const manifest = validateActivationManifest(await c.req.json());
    if (manifest.activatedBy.operatorId !== operatorId) {
      return financeFail("GST_ACTIVATION_OPERATOR_MISMATCH", "Manifest operator must match the authenticated operator.", 403);
    }

    const rateService = service(c);
    const preflight =
      rateService.preflightActivation(
        manifest,
      );

    if (!preflight.passed) {
      return c.json(
        {
          success: false,
          error: {
            code: "GST_ACTIVATION_COMPLETENESS_GATE_FAILED",
            message:
              "The GST statutory activation failed the completeness gate and was not imported.",
            report:
              rateService
                .preflightActivationReport(
                  manifest,
                ),
          },
        },
        409,
      );
    }

    return financeOk(
      await rateService.importActivation(
        manifest,
      ),
      201,
    );
  } catch (error) { return financeHandleError(error); }
});


indiaGstRateRoutes.post(
  "/activations/preflight/report",
  async (c) => {
    try {
      requireOperator(c);

      const manifest =
        validateActivationManifest(
          await c.req.json(),
        );

      return financeOk(
        service(c)
          .preflightActivationReport(
            manifest,
          ),
      );
    } catch (error) {
      return financeHandleError(
        error,
      );
    }
  },
);

indiaGstRateRoutes.post(
  "/activations/preflight",
  async (c) => {
    try {
      requireOperator(c);
      const manifest =
        validateActivationManifest(
          await c.req.json(),
        );

      return financeOk(
        service(c)
          .preflightActivation(
            manifest,
          ),
      );
    } catch (error) {
      return financeHandleError(
        error,
      );
    }
  },
);

indiaGstRateRoutes.get("/activations/active", async (c) => {
  try {
    const active = await service(c).getActive();
    return active ? financeOk(active) : financeFail("GST_ACTIVE_VERSION_NOT_FOUND", "No active India GST rate version exists.", 404);
  } catch (error) { return financeHandleError(error); }
});

indiaGstRateRoutes.get("/activations", async (c) => {
  try {
    const limit = Math.min(Math.max(Number(c.req.query("limit") ?? 50), 1), 250);
    const offset = Math.max(Number(c.req.query("offset") ?? 0), 0);
    return financeOk(await service(c).listActivations(limit, offset));
  } catch (error) { return financeHandleError(error); }
});


indiaGstRateRoutes.get(
  "/activations/active/completeness-audit",
  async (c) => {
    try {
      const effectiveOn =
        c.req.query("effectiveOn") ??
        new Date()
          .toISOString()
          .slice(0, 10);

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(
          effectiveOn,
        )
      ) {
        return financeFail(
          "GST_AUDIT_EFFECTIVE_DATE_INVALID",
          "effectiveOn must use YYYY-MM-DD.",
          400,
        );
      }

      return financeOk(
        await service(c)
          .auditActiveCompleteness(
            effectiveOn,
          ),
      );
    } catch (error) {
      return financeHandleError(
        error,
      );
    }
  },
);

indiaGstRateRoutes.get("/activations/:activationId", async (c) => {
  try {
    const item = await service(c).getActivation(c.req.param("activationId"));
    return item ? financeOk(item) : financeFail("GST_ACTIVATION_NOT_FOUND", "GST activation not found.", 404);
  } catch (error) { return financeHandleError(error); }
});

indiaGstRateRoutes.post("/activations/:activationId/rollback", async (c) => {
  try {
    const operatorId = requireOperator(c);
    if (c.req.header("x-confirm-gst-rollback") !== "ROLLBACK") {
      return financeFail("GST_ROLLBACK_CONFIRMATION_REQUIRED", "Set x-confirm-gst-rollback: ROLLBACK to continue.", 400);
    }
    const input = validateRollbackRequest(await c.req.json());
    if (input.operatorId !== operatorId) {
      return financeFail("GST_ROLLBACK_OPERATOR_MISMATCH", "Rollback operator must match the authenticated operator.", 403);
    }
    return financeOk(await service(c).rollback(c.req.param("activationId"), input));
  } catch (error) { return financeHandleError(error); }
});


indiaGstRateRoutes.post("/determine", async (c) => {
  try {
    const input = validateRateDeterminationInput(await c.req.json());
    return financeOk(await service(c).determineRate(input));
  } catch (error) { return financeHandleError(error); }
});

indiaGstRateRoutes.get("/rates/search", async (c) => {
  try {
    const query = parseRateSearchQuery(c.req.query());
    const result = await service(c).searchRates(query);
    return financeOk({ ...result, limit: query.limit, offset: query.offset });
  } catch (error) { return financeHandleError(error); }
});

indiaGstRateRoutes.get("/rates/:classificationCode", async (c) => {
  try {
    const query = parseRateSearchQuery({
      ...c.req.query(),
      classificationCode: c.req.param("classificationCode"),
    });
    const result = await service(c).searchRates(query);
    return financeOk({ ...result, limit: query.limit, offset: query.offset });
  } catch (error) { return financeHandleError(error); }
});
