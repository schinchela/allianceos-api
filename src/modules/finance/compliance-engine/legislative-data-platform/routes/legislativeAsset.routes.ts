import { Hono } from "hono";

import {
  D1ClassificationCatalogueRepository,
} from "../classification";

import {
  ClassificationRateService,
  D1ClassificationRateRepository,
} from "../rates";

import {
  ClassificationCatalogueService,
} from "../classification";

import type {
  ClassificationSystem,
  LegislativeClassificationHierarchyLevel,
} from "../classification";

import {
  IndiaClassificationDatasetImporter,
  IndiaGstRateDatasetImporter,
  IndiaGstStatutoryDeterminationAdapter,
} from "../providers/india";

import type {
  IndiaClassificationDataset,
  IndiaClassificationImportInput,
  IndiaGstRateDataset,
  IndiaGstRateImportInput,
  IndiaGstStatutoryDeterminationRequest,
} from "../providers/india";

import { LegislativeAssetService } from "../services";

type Bindings = {
  DB: D1Database;
};

type Variables = {
  tenantId?: string;
  userId?: string;
};

export const legislativeAssetRoutes = new Hono<{
  Bindings: Bindings;
  Variables: Variables;
}>();

function parseBoolean(
  value: string | undefined,
  fallback: boolean,
): boolean {
  if (value === undefined) {
    return fallback;
  }

  return value !== "false";
}

function parseInteger(
  value: string | undefined,
  fallback: number,
): number {
  if (value === undefined) {
    return fallback;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? Math.trunc(parsed)
    : fallback;
}

function getActorId(c: any): string | null {
  return (
    c.get("userId") ||
    c.req.header("x-user-id") ||
    null
  );
}

function classificationServices(c: any) {
  const repository =
    new D1ClassificationCatalogueRepository(
      c.env.DB,
    );

  const rateRepository =
    new D1ClassificationRateRepository(
      c.env.DB,
    );

  return {
    repository,
    catalogue:
      new ClassificationCatalogueService(
        repository,
      ),
    importer:
      new IndiaClassificationDatasetImporter(
        repository,
      ),
    rateRepository,
    rates:
      new ClassificationRateService(
        rateRepository,
      ),
    rateImporter:
      new IndiaGstRateDatasetImporter(
        repository,
        rateRepository,
      ),
    determination:
      new IndiaGstStatutoryDeterminationAdapter(
        new ClassificationCatalogueService(
          repository,
        ),
        new ClassificationRateService(
          rateRepository,
        ),
      ),
  };
}

function errorResponse(
  c: any,
  status: 400 | 404 | 409 | 500,
  code: string,
  message: string,
  details?: unknown,
) {
  return c.json(
    {
      success: false,
      error: {
        code,
        message,
        ...(details !== undefined
          ? { details }
          : {}),
      },
    },
    status,
  );
}

function normaliseImportInput(
  body: unknown,
  actorId: string | null,
): IndiaClassificationImportInput | null {
  if (
    !body ||
    typeof body !== "object" ||
    !("dataset" in body)
  ) {
    return null;
  }

  const candidate = body as {
    dataset?: IndiaClassificationDataset;
    activate?: boolean;
    chunkSize?: number;
  };

  if (
    !candidate.dataset ||
    typeof candidate.dataset !== "object"
  ) {
    return null;
  }

  return {
    dataset: candidate.dataset,
    activate:
      candidate.activate !== false,
    chunkSize: candidate.chunkSize,
    importedBy: actorId,
  };
}

function normaliseRateImportInput(
  body: unknown,
  actorId: string | null,
): IndiaGstRateImportInput | null {
  if (
    !body ||
    typeof body !== "object" ||
    !("dataset" in body)
  ) {
    return null;
  }

  const candidate = body as {
    dataset?: IndiaGstRateDataset;
    activate?: boolean;
    chunkSize?: number;
  };

  if (
    !candidate.dataset ||
    typeof candidate.dataset !== "object"
  ) {
    return null;
  }

  return {
    dataset: candidate.dataset,
    activate:
      candidate.activate === true,
    chunkSize: candidate.chunkSize,
    importedBy: actorId,
  };
}


legislativeAssetRoutes.get(
  "/assets",
  async (c) => {
    const service =
      new LegislativeAssetService();

    return c.json({
      success: true,
      data: service.list({
        countryCode:
          c.req.query("countryCode") ||
          undefined,
        lawCode:
          c.req.query("lawCode") ||
          undefined,
        lawVersion:
          c.req.query("lawVersion") ||
          undefined,
        assetType: c.req.query(
          "assetType",
        ) as any,
        enabledOnly:
          c.req.query("enabledOnly") !==
          "false",
      }),
    });
  },
);

legislativeAssetRoutes.get(
  "/assets/:id",
  async (c) => {
    const service =
      new LegislativeAssetService();

    return c.json({
      success: true,
      data: service.get(
        c.req.param("id"),
      ),
    });
  },
);

legislativeAssetRoutes.get(
  "/rates",
  async (c) => {
    const service =
      new LegislativeAssetService();

    return c.json({
      success: true,
      data: service.getRates(
        c.req.query("countryCode") ||
          "IN",
        c.req.query("lawCode") ||
          "INDIA_GST",
        c.req.query("lawVersion") ||
          "2017",
      ),
    });
  },
);

legislativeAssetRoutes.get(
  "/notifications",
  async (c) => {
    const service =
      new LegislativeAssetService();

    return c.json({
      success: true,
      data: service.getNotifications(
        c.req.query("countryCode") ||
          "IN",
        c.req.query("lawCode") ||
          "INDIA_GST",
        c.req.query("lawVersion") ||
          "2017",
      ),
    });
  },
);

legislativeAssetRoutes.get(
  "/classifications/resolve",
  async (c) => {
    try {
      const code =
        c.req.query("code")?.trim();
      const classificationSystem =
        c.req.query(
          "classificationSystem",
        ) as ClassificationSystem | undefined;

      if (!code) {
        return errorResponse(
          c,
          400,
          "CODE_REQUIRED",
          "Classification code is required.",
        );
      }

      if (!classificationSystem) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_SYSTEM_REQUIRED",
          "classificationSystem is required.",
        );
      }

      const { catalogue } =
        classificationServices(c);

      const classification =
        await catalogue.resolveEffectiveCode(
          {
            providerCode:
              c.req.query(
                "providerCode",
              ) || "INDIA_GST",
            countryCode:
              c.req.query(
                "countryCode",
              ) || "IN",
            lawCode:
              c.req.query("lawCode") ||
              "INDIA_GST",
            lawVersion:
              c.req.query(
                "lawVersion",
              ) || undefined,
            classificationSystem,
            code,
            transactionDate:
              c.req.query(
                "transactionDate",
              ) ||
              new Date()
                .toISOString()
                .slice(0, 10),
          },
        );

      if (!classification) {
        return errorResponse(
          c,
          404,
          "CLASSIFICATION_NOT_FOUND",
          "No effective classification was found for the requested code and date.",
        );
      }

      return c.json({
        success: true,
        data: {
          classification,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RESOLUTION_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to resolve classification.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classifications",
  async (c) => {
    try {
      const { catalogue } =
        classificationServices(c);

      const result =
        await catalogue.search({
          providerCode:
            c.req.query(
              "providerCode",
            ) || "INDIA_GST",
          countryCode:
            c.req.query(
              "countryCode",
            ) || "IN",
          lawCode:
            c.req.query("lawCode") ||
            "INDIA_GST",
          lawVersion:
            c.req.query(
              "lawVersion",
            ) || undefined,
          classificationSystem:
            (c.req.query(
              "classificationSystem",
            ) as
              | ClassificationSystem
              | undefined) || undefined,
          query:
            c.req.query("query") ||
            undefined,
          codePrefix:
            c.req.query(
              "codePrefix",
            ) || undefined,
          parentId:
            c.req.query("parentId") ||
            undefined,
          parentCode:
            c.req.query(
              "parentCode",
            ) || undefined,
          hierarchyLevel:
            (c.req.query(
              "hierarchyLevel",
            ) as
              | LegislativeClassificationHierarchyLevel
              | undefined) || undefined,
          transactionDate:
            c.req.query(
              "transactionDate",
            ) || undefined,
          activeOnly: parseBoolean(
            c.req.query("activeOnly"),
            true,
          ),
          leafOnly: parseBoolean(
            c.req.query("leafOnly"),
            false,
          ),
          limit: parseInteger(
            c.req.query("limit"),
            50,
          ),
          offset: parseInteger(
            c.req.query("offset"),
            0,
          ),
        });

      return c.json({
        success: true,
        data: result,
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_SEARCH_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to search classifications.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classifications/children",
  async (c) => {
    try {
      const classificationSystem =
        c.req.query(
          "classificationSystem",
        ) as ClassificationSystem | undefined;

      if (
        classificationSystem !== "HSN" &&
        classificationSystem !== "SAC"
      ) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_SYSTEM_INVALID",
          "classificationSystem must be HSN or SAC.",
        );
      }

      const parentCode =
        c.req.query("parentCode")?.trim();

      const hierarchyLevel =
        c.req.query(
          "hierarchyLevel",
        ) as
          | LegislativeClassificationHierarchyLevel
          | undefined;

      if (!parentCode && !hierarchyLevel) {
        return errorResponse(
          c,
          400,
          "PARENT_OR_LEVEL_REQUIRED",
          "Provide parentCode for child navigation or hierarchyLevel for a root-level query.",
        );
      }

      const { catalogue } =
        classificationServices(c);

      const result =
        await catalogue.search({
          providerCode:
            c.req.query(
              "providerCode",
            ) || "INDIA_GST",
          countryCode:
            c.req.query(
              "countryCode",
            ) || "IN",
          lawCode:
            c.req.query("lawCode") ||
            "INDIA_GST",
          lawVersion:
            c.req.query(
              "lawVersion",
            ) || undefined,
          classificationSystem,
          parentCode:
            parentCode || undefined,
          hierarchyLevel,
          transactionDate:
            c.req.query(
              "transactionDate",
            ) || undefined,
          activeOnly: true,
          leafOnly: parseBoolean(
            c.req.query("leafOnly"),
            false,
          ),
          limit: parseInteger(
            c.req.query("limit"),
            250,
          ),
          offset: parseInteger(
            c.req.query("offset"),
            0,
          ),
        });

      return c.json({
        success: true,
        data: {
          ...result,
          parentCode:
            parentCode || null,
          classificationSystem,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_CHILDREN_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to load classification children.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classifications/hierarchy",
  async (c) => {
    try {
      const code =
        c.req.query("code")?.trim();

      const classificationSystem =
        c.req.query(
          "classificationSystem",
        ) as ClassificationSystem | undefined;

      if (!code) {
        return errorResponse(
          c,
          400,
          "CODE_REQUIRED",
          "Classification code is required.",
        );
      }

      if (
        classificationSystem !== "HSN" &&
        classificationSystem !== "SAC"
      ) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_SYSTEM_INVALID",
          "classificationSystem must be HSN or SAC.",
        );
      }

      const { catalogue } =
        classificationServices(c);

      const hierarchy =
        await catalogue.resolveHierarchy({
          providerCode:
            c.req.query(
              "providerCode",
            ) || "INDIA_GST",
          countryCode:
            c.req.query(
              "countryCode",
            ) || "IN",
          lawCode:
            c.req.query("lawCode") ||
            "INDIA_GST",
          lawVersion:
            c.req.query(
              "lawVersion",
            ) || undefined,
          classificationSystem,
          code,
          transactionDate:
            c.req.query(
              "transactionDate",
            ) ||
              new Date()
                .toISOString()
                .slice(0, 10),
        });

      if (!hierarchy) {
        return errorResponse(
          c,
          404,
          "CLASSIFICATION_NOT_FOUND",
          "No effective classification hierarchy was found for the requested code and date.",
        );
      }

      const children =
        await catalogue.search({
          providerCode:
            c.req.query(
              "providerCode",
            ) || "INDIA_GST",
          countryCode:
            c.req.query(
              "countryCode",
            ) || "IN",
          lawCode:
            c.req.query("lawCode") ||
            "INDIA_GST",
          lawVersion:
            c.req.query(
              "lawVersion",
            ) || undefined,
          classificationSystem,
          parentCode:
            hierarchy.classification
              .normalizedCode,
          transactionDate:
            c.req.query(
              "transactionDate",
            ) || undefined,
          activeOnly: true,
          leafOnly: false,
          limit: 250,
          offset: 0,
        });

      return c.json({
        success: true,
        data: {
          ...hierarchy,
          children: children.items,
          childCount:
            children.total,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_HIERARCHY_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to load classification hierarchy.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classifications/:id",
  async (c) => {
    try {
      const { catalogue } =
        classificationServices(c);

      const classification =
        await catalogue.getById(
          c.req.param("id"),
        );

      if (!classification) {
        return errorResponse(
          c,
          404,
          "CLASSIFICATION_NOT_FOUND",
          "Classification not found.",
        );
      }

      return c.json({
        success: true,
        data: {
          classification,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_DETAIL_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to load classification.",
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/india/gst/determine",
  async (c) => {
    try {
      const body =
        await c.req.json<
          IndiaGstStatutoryDeterminationRequest
        >();

      if (
        !body ||
        typeof body !== "object"
      ) {
        return errorResponse(
          c,
          400,
          "GST_DETERMINATION_REQUEST_REQUIRED",
          "A statutory determination request is required.",
        );
      }

      const {
        classificationSystem,
        classificationCode,
        transactionDate,
      } = body;

      if (
        classificationSystem !== "HSN" &&
        classificationSystem !== "SAC"
      ) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_SYSTEM_INVALID",
          "classificationSystem must be HSN or SAC.",
        );
      }

      if (
        !classificationCode?.trim()
      ) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_CODE_REQUIRED",
          "classificationCode is required.",
        );
      }

      if (
        !transactionDate?.trim()
      ) {
        return errorResponse(
          c,
          400,
          "TRANSACTION_DATE_REQUIRED",
          "transactionDate is required.",
        );
      }

      const { determination } =
        classificationServices(c);

      const result =
        await determination.determine({
          ...body,
          classificationCode:
            classificationCode.trim(),
          transactionDate:
            transactionDate.trim(),
        });

      return c.json({
        success: true,
        data: {
          determination: result,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "GST_STATUTORY_DETERMINATION_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to determine the India GST statutory treatment.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classification-rates/resolve",
  async (c) => {
    try {
      const classificationCode =
        c.req.query("classificationCode")?.trim();

      const classificationSystem =
        c.req.query(
          "classificationSystem",
        ) as ClassificationSystem | undefined;

      if (!classificationCode) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_CODE_REQUIRED",
          "classificationCode is required.",
        );
      }

      if (!classificationSystem) {
        return errorResponse(
          c,
          400,
          "CLASSIFICATION_SYSTEM_REQUIRED",
          "classificationSystem is required.",
        );
      }

      const { rates } =
        classificationServices(c);

      const result = await rates.resolve({
        providerCode:
          c.req.query("providerCode") ||
          "INDIA_GST",
        countryCode:
          c.req.query("countryCode") ||
          "IN",
        lawCode:
          c.req.query("lawCode") ||
          "INDIA_GST",
        lawVersion:
          c.req.query("lawVersion") ||
          undefined,
        classificationSystem,
        classificationCode,
        transactionDate:
          c.req.query("transactionDate") ||
          new Date()
            .toISOString()
            .slice(0, 10),
        includeConditional:
          parseBoolean(
            c.req.query(
              "includeConditional",
            ),
            false,
          ),
      });

      return c.json({
        success: true,
        data: {
          resolution: result,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RATE_RESOLUTION_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to resolve classification rates.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classification-rates",
  async (c) => {
    try {
      const { rates } =
        classificationServices(c);

      const result = await rates.search({
        providerCode:
          c.req.query("providerCode") ||
          "INDIA_GST",
        countryCode:
          c.req.query("countryCode") ||
          "IN",
        lawCode:
          c.req.query("lawCode") ||
          "INDIA_GST",
        lawVersion:
          c.req.query("lawVersion") ||
          undefined,
        classificationSystem:
          (c.req.query(
            "classificationSystem",
          ) as ClassificationSystem | undefined) ||
          undefined,
        classificationCode:
          c.req.query(
            "classificationCode",
          ) || undefined,
        transactionDate:
          c.req.query(
            "transactionDate",
          ) || undefined,
        taxability:
          (c.req.query("taxability") as any) ||
          undefined,
        rateEntryType:
          (c.req.query(
            "rateEntryType",
          ) as any) || undefined,
        reverseChargeApplicable:
          c.req.query(
            "reverseChargeApplicable",
          ) === undefined
            ? undefined
            : parseBoolean(
                c.req.query(
                  "reverseChargeApplicable",
                ),
                false,
              ),
        importBatchId:
          c.req.query("importBatchId") ||
          undefined,
        status:
          (c.req.query("status") as any) ||
          undefined,
        activeOnly: parseBoolean(
          c.req.query("activeOnly"),
          true,
        ),
        limit: parseInteger(
          c.req.query("limit"),
          50,
        ),
        offset: parseInteger(
          c.req.query("offset"),
          0,
        ),
      });

      return c.json({
        success: true,
        data: result,
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RATE_SEARCH_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to search classification rates.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/classification-rates/:id",
  async (c) => {
    try {
      const { rates } =
        classificationServices(c);

      const rate = await rates.getById(
        c.req.param("id"),
      );

      if (!rate) {
        return errorResponse(
          c,
          404,
          "CLASSIFICATION_RATE_NOT_FOUND",
          "Classification rate not found.",
        );
      }

      return c.json({
        success: true,
        data: {
          rate,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RATE_DETAIL_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to load classification rate.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/import-batches",
  async (c) => {
    try {
      const { catalogue } =
        classificationServices(c);

      const result =
        await catalogue.searchImportBatches({
          providerCode:
            c.req.query("providerCode") ||
            "INDIA_GST",
          countryCode:
            c.req.query("countryCode") ||
            "IN",
          lawCode:
            c.req.query("lawCode") ||
            "INDIA_GST",
          lawVersion:
            c.req.query("lawVersion") ||
            undefined,
          datasetType:
            (c.req.query("datasetType") as
              | "HSN"
              | "SAC"
              | "CLASSIFICATION_RATE"
              | "NOTIFICATION"
              | "OTHER"
              | undefined) || undefined,
          validationStatus:
            (c.req.query(
              "validationStatus",
            ) as
              | "PENDING"
              | "VALIDATING"
              | "VALID"
              | "VALID_WITH_WARNINGS"
              | "INVALID"
              | "SUPERSEDED"
              | undefined) || undefined,
          limit: parseInteger(
            c.req.query("limit"),
            50,
          ),
          offset: parseInteger(
            c.req.query("offset"),
            0,
          ),
        });

      return c.json({
        success: true,
        data: result,
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "IMPORT_BATCH_SEARCH_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to search import batches.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/import-batches/:id",
  async (c) => {
    try {
      const { catalogue } =
        classificationServices(c);

      const batch =
        await catalogue.getImportBatchById(
          c.req.param("id"),
        );

      if (!batch) {
        return errorResponse(
          c,
          404,
          "IMPORT_BATCH_NOT_FOUND",
          "Legislative import batch not found.",
        );
      }

      return c.json({
        success: true,
        data: {
          batch,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "IMPORT_BATCH_DETAIL_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to load import batch.",
      );
    }
  },
);

legislativeAssetRoutes.get(
  "/import-batches/:id/rate-review",
  async (c) => {
    try {
      const batchId = c.req.param("id");

      const {
        catalogue,
        rates,
      } = classificationServices(c);

      const batch =
        await catalogue.getImportBatchById(
          batchId,
        );

      if (!batch) {
        return errorResponse(
          c,
          404,
          "IMPORT_BATCH_NOT_FOUND",
          "Legislative import batch not found.",
        );
      }

      if (
        batch.datasetType !==
        "CLASSIFICATION_RATE"
      ) {
        return errorResponse(
          c,
          409,
          "IMPORT_BATCH_TYPE_INVALID",
          "The selected batch does not contain classification rates.",
        );
      }

      const result = await rates.search({
        countryCode:
          batch.countryCode,
        lawCode: batch.lawCode,
        providerCode:
          batch.providerCode,
        lawVersion:
          batch.lawVersion,
        importBatchId: batch.id,
        activeOnly: false,
        limit: 250,
        offset: 0,
      });

      const byStatus:
        Record<string, number> = {};

      const byTaxability:
        Record<string, number> = {};

      const byClassificationSystem:
        Record<string, number> = {};

      let conditionalRateCount = 0;
      let reverseChargeRateCount = 0;
      let cessRateCount = 0;

      for (const rate of result.items) {
        byStatus[rate.status] =
          (byStatus[rate.status] ?? 0) + 1;

        byTaxability[rate.taxability] =
          (byTaxability[rate.taxability] ??
            0) + 1;

        byClassificationSystem[
          rate.classificationSystem
        ] =
          (byClassificationSystem[
            rate.classificationSystem
          ] ?? 0) + 1;

        if (
          rate.conditionExpression ||
          rate.requiredConditions ||
          rate.excludedConditions
        ) {
          conditionalRateCount += 1;
        }

        if (
          rate.reverseChargeApplicable
        ) {
          reverseChargeRateCount += 1;
        }

        if (
          (rate.cessRate ?? 0) > 0 ||
          (rate.cessAmount ?? 0) > 0
        ) {
          cessRateCount += 1;
        }
      }

      return c.json({
        success: true,
        data: {
          batch,
          summary: {
            totalRateCount:
              result.total,
            loadedRateCount:
              result.items.length,
            byStatus,
            byTaxability,
            byClassificationSystem,
            conditionalRateCount,
            reverseChargeRateCount,
            cessRateCount,
          },
          sampleRates:
            result.items.slice(0, 25),
          validationReport:
            batch.validationReport,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RATE_REVIEW_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to load the classification-rate batch review.",
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/import-batches/:id/activate-rates",
  async (c) => {
    try {
      const body = await c.req.json<{
        supersedeBatchId?: string | null;
      }>();

      const batchId = c.req.param("id");
      const actorId = getActorId(c);
      const activatedAt =
        new Date().toISOString();

      const {
        catalogue,
        rates,
      } = classificationServices(c);

      const batch =
        await catalogue.getImportBatchById(
          batchId,
        );

      if (!batch) {
        return errorResponse(
          c,
          404,
          "IMPORT_BATCH_NOT_FOUND",
          "Legislative import batch not found.",
        );
      }

      if (
        batch.datasetType !==
        "CLASSIFICATION_RATE"
      ) {
        return errorResponse(
          c,
          409,
          "IMPORT_BATCH_TYPE_INVALID",
          "Only a classification-rate batch can be activated through this endpoint.",
        );
      }

      if (
        batch.validationStatus !== "VALID" &&
        batch.validationStatus !==
          "VALID_WITH_WARNINGS"
      ) {
        return errorResponse(
          c,
          409,
          "IMPORT_BATCH_NOT_VALIDATED",
          "Only a validated classification-rate batch can be activated.",
        );
      }

      if (
        batch.importedRecordCount <= 0
      ) {
        return errorResponse(
          c,
          409,
          "IMPORT_BATCH_EMPTY",
          "An empty classification-rate batch cannot be activated.",
        );
      }

      const supersedeBatchId =
        body?.supersedeBatchId ?? null;

      if (supersedeBatchId) {
        const supersededBatch =
          await catalogue.getImportBatchById(
            supersedeBatchId,
          );

        if (!supersededBatch) {
          return errorResponse(
            c,
            404,
            "SUPERSEDED_BATCH_NOT_FOUND",
            "The classification-rate batch selected for supersession was not found.",
          );
        }

        if (
          supersededBatch.id === batch.id ||
          supersededBatch.datasetType !==
            "CLASSIFICATION_RATE" ||
          supersededBatch.providerCode !==
            batch.providerCode ||
          supersededBatch.countryCode !==
            batch.countryCode ||
          supersededBatch.lawCode !==
            batch.lawCode
        ) {
          return errorResponse(
            c,
            409,
            "SUPERSEDED_BATCH_INVALID",
            "Only an older classification-rate batch for the same provider, country and law can be superseded.",
          );
        }
      }

      await rates.activateBatch({
        importBatchId: batchId,
        activatedAt,
        activatedBy: actorId,
        supersedeBatchId,
        newEffectiveFrom:
          batch.effectiveFrom,
      });

      await catalogue.updateImportBatch(
        batchId,
        {
          activatedAt,
          updatedAt: activatedAt,
          updatedBy: actorId,
        },
      );

      if (supersedeBatchId) {
        await catalogue.updateImportBatch(
          supersedeBatchId,
          {
            validationStatus:
              "SUPERSEDED",
            supersededByBatchId:
              batchId,
            updatedAt: activatedAt,
            updatedBy: actorId,
          },
        );
      }

      const activatedBatch =
        await catalogue.getImportBatchById(
          batchId,
        );

      return c.json({
        success: true,
        data: {
          batch: activatedBatch,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RATE_BATCH_ACTIVATION_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to activate classification-rate batch.",
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/import-batches/:id/activate",
  async (c) => {
    try {
      const body = await c.req.json<{
        supersedeBatchId?: string | null;
      }>();

      const batchId = c.req.param("id");
      const actorId = getActorId(c);
      const activatedAt =
        new Date().toISOString();

      const { catalogue } =
        classificationServices(c);

      const batch =
        await catalogue.getImportBatchById(
          batchId,
        );

      if (!batch) {
        return errorResponse(
          c,
          404,
          "IMPORT_BATCH_NOT_FOUND",
          "Legislative import batch not found.",
        );
      }

      await catalogue.activateImportBatch({
        batchId,
        activatedAt,
        activatedBy: actorId,
        supersedeBatchId:
          body?.supersedeBatchId ?? null,
      });

      const activatedBatch =
        await catalogue.getImportBatchById(
          batchId,
        );

      return c.json({
        success: true,
        data: {
          batch: activatedBatch,
        },
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to activate legislative import batch.";

      const isConflict =
        message.includes("validated") ||
        message.includes("empty") ||
        message.includes("supersed");

      return errorResponse(
        c,
        isConflict ? 409 : 500,
        "IMPORT_BATCH_ACTIVATION_FAILED",
        message,
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/india/classification-rates/import-preview",
  async (c) => {
    try {
      const input =
        normaliseRateImportInput(
          await c.req.json(),
          getActorId(c),
        );

      if (!input) {
        return errorResponse(
          c,
          400,
          "RATE_IMPORT_DATASET_REQUIRED",
          "Request body must contain a valid rate dataset object.",
        );
      }

      const { rateImporter } =
        classificationServices(c);

      const preview =
        rateImporter.preview(input);

      return c.json({
        success: true,
        data: {
          preview,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        400,
        "RATE_IMPORT_PREVIEW_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to preview rate import.",
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/india/classification-rates/import",
  async (c) => {
    try {
      const input =
        normaliseRateImportInput(
          await c.req.json(),
          getActorId(c),
        );

      if (!input) {
        return errorResponse(
          c,
          400,
          "RATE_IMPORT_DATASET_REQUIRED",
          "Request body must contain a valid rate dataset object.",
        );
      }

      const { rateImporter } =
        classificationServices(c);

      const result =
        await rateImporter.import(input);

      if (
        result.validationStatus ===
        "INVALID"
      ) {
        return errorResponse(
          c,
          409,
          "RATE_IMPORT_VALIDATION_FAILED",
          "The rate dataset failed validation and no rates were imported.",
          result,
        );
      }

      return c.json(
        {
          success: true,
          data: {
            result,
          },
        },
        201,
      );
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_RATE_IMPORT_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to import classification-rate dataset.",
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/india/classifications/import-preview",
  async (c) => {
    try {
      const input =
        normaliseImportInput(
          await c.req.json(),
          getActorId(c),
        );

      if (!input) {
        return errorResponse(
          c,
          400,
          "IMPORT_DATASET_REQUIRED",
          "Request body must contain a valid dataset object.",
        );
      }

      if (
        input.dataset
          .classificationSystem !==
          "HSN" &&
        input.dataset
          .classificationSystem !==
          "SAC"
      ) {
        return errorResponse(
          c,
          400,
          "INDIA_CLASSIFICATION_SYSTEM_INVALID",
          "India classification import supports only HSN or SAC.",
        );
      }

      const { importer } =
        classificationServices(c);

      const preview =
        importer.preview(input);

      return c.json({
        success: true,
        data: {
          preview,
        },
      });
    } catch (error) {
      return errorResponse(
        c,
        400,
        "IMPORT_PREVIEW_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to preview classification import.",
      );
    }
  },
);

legislativeAssetRoutes.post(
  "/india/classifications/import",
  async (c) => {
    try {
      const input =
        normaliseImportInput(
          await c.req.json(),
          getActorId(c),
        );

      if (!input) {
        return errorResponse(
          c,
          400,
          "IMPORT_DATASET_REQUIRED",
          "Request body must contain a valid dataset object.",
        );
      }

      if (
        input.dataset
          .classificationSystem !==
          "HSN" &&
        input.dataset
          .classificationSystem !==
          "SAC"
      ) {
        return errorResponse(
          c,
          400,
          "INDIA_CLASSIFICATION_SYSTEM_INVALID",
          "India classification import supports only HSN or SAC.",
        );
      }

      const { importer } =
        classificationServices(c);

      const result =
        await importer.import(input);

      if (
        result.validationStatus ===
        "INVALID"
      ) {
        return errorResponse(
          c,
          409,
          "IMPORT_VALIDATION_FAILED",
          "The dataset failed validation and no classifications were imported.",
          result,
        );
      }

      return c.json(
        {
          success: true,
          data: {
            result,
          },
        },
        201,
      );
    } catch (error) {
      return errorResponse(
        c,
        500,
        "CLASSIFICATION_IMPORT_FAILED",
        error instanceof Error
          ? error.message
          : "Unable to import classification dataset.",
      );
    }
  },
);
