import {
  DefaultIndiaGstRateDeterminationAdapter,
} from "../../../india-gst-rate-engine/adapters/defaultIndiaGstRateDetermination.adapter";

import {
  IndiaGstRateRepository,
} from "../../../india-gst-rate-engine/repositories/indiaGstRate.repository";

import {
  IndiaGstRateService,
} from "../../../india-gst-rate-engine/services/indiaGstRate.service";

import {
  RateDeterminationService,
} from "../../rate-determination-engine";

import type {
  TaxDeterminationContext,
} from "../entities";

import type {
  TaxPipelineProvider,
} from "./taxPipeline.provider";

export class RateDeterminationPipelineProvider
  implements TaxPipelineProvider {
  readonly providerCode =
    "RATE_DETERMINATION_PIPELINE_PROVIDER";

  readonly stageCode =
    "040_RATE_DETERMINATION";

  private readonly statutoryService:
    IndiaGstRateService | null;

  private readonly statutoryAdapter:
    DefaultIndiaGstRateDeterminationAdapter | null;

  constructor(
    db?: D1Database,
  ) {
    if (!db) {
      this.statutoryService = null;
      this.statutoryAdapter = null;
      return;
    }

    const repository =
      new IndiaGstRateRepository(db);

    this.statutoryService =
      new IndiaGstRateService(
        repository,
      );

    this.statutoryAdapter =
      new DefaultIndiaGstRateDeterminationAdapter(
        this.statutoryService,
      );
  }

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const input =
      context.input;

    const firstLine =
      input.lines[0];

    if (!firstLine) {
      throw new Error(
        "At least one transaction line is required for rate determination.",
      );
    }

    if (
      input.metadata?.trustedStatutoryDetermination ===
      true
    ) {
      const metadata =
        firstLine.metadata ?? {};

      const gstRate =
        Number(
          firstLine.taxRate ?? 0,
        );

      const rate = {
        rateCode:
          String(
            metadata.selectedRateId ??
            "TRUSTED_STATUTORY_RATE",
          ),
        rateName:
          `GST Rate ${gstRate}%`,
        countryCode:
          input.context.countryCode,
        lawCode:
          input.context.lawCode,
        lawVersion:
          input.context.lawVersion,
        gstRate,
        breakup: {
          cgstRate:
            Number(
              metadata.cgstRate ?? 0,
            ),
          sgstRate:
            Number(
              metadata.sgstRate ?? 0,
            ),
          igstRate:
            Number(
              metadata.igstRate ?? 0,
            ),
          utgstRate:
            Number(
              metadata.utgstRate ?? 0,
            ),
          cessRate:
            Number(
              metadata.cessRate ?? 0,
            ),
        },
        source: {
          notificationAssetId:
            String(
              metadata.statutorySnapshotId ??
              "",
            ),
          notificationNumber:
            String(
              metadata.notificationNumber ??
              "TRUSTED_STATUTORY_SNAPSHOT",
            ),
          serialNumber:
            metadata.notificationSerialNumber
              ? String(
                  metadata.notificationSerialNumber,
                )
              : undefined,
          effectiveFrom:
            input.context.transactionDate,
          effectiveTo:
            null,
        },
        exemption:
          firstLine.taxTreatment ===
          "EXEMPT",
        reverseChargeApplicable:
          metadata.reverseChargeApplicable ===
          true,
        compositionApplicable:
          false,
        metadata: {
          source:
            "IMMUTABLE_STATUTORY_SNAPSHOT",
          statutorySnapshotId:
            metadata.statutorySnapshotId ??
            null,
          statutoryDeterminationHash:
            metadata.statutoryDeterminationHash ??
            null,
        },
      };

      return {
        ...context,
        stages: {
          ...context.stages,
          rate,
        },
        metadata: {
          ...context.metadata,
          rateSource:
            "IMMUTABLE_STATUTORY_SNAPSHOT",
        },
      };
    }

    if (
      input.context.countryCode === "IN" &&
      input.context.lawCode ===
        "INDIA_GST" &&
      this.statutoryAdapter &&
      this.statutoryService
    ) {
      const classificationCode =
        firstLine.hsnOrSac?.trim();

      if (!classificationCode) {
        throw new Error(
          "HSN or SAC code is required for India GST rate determination.",
        );
      }

      const active =
        await this.statutoryService
          .getActive();

      if (!active) {
        throw new Error(
          "NO_ACTIVE_INDIA_GST_RATE_ACTIVATION",
        );
      }

      if (
        input.context.transactionDate <
        active.effectiveFrom
      ) {
        throw new Error(
          "HISTORICAL_RATE_NOT_LOADED",
        );
      }

      const classificationSystem =
        firstLine.itemType === "SERVICES"
          ? "SAC"
          : "HSN";

      const facts: Record<string, unknown> = {
        ...(input.metadata ?? {}),
        ...(firstLine.metadata ?? {}),
        itemType:
          firstLine.itemType ?? null,
        supplierRegistered:
          input.supplier?.isRegistered ??
          null,
        recipientRegistered:
          input.recipient?.isRegistered ??
          null,
        supplierCompositionDealer:
          input.supplier
            ?.isCompositionDealer ??
          null,
        supplierStateCode:
          input.supplier?.stateCode ??
          null,
        recipientStateCode:
          input.recipient?.stateCode ??
          null,
        sourceStateCode:
          input.sourceStateCode ?? null,
        destinationStateCode:
          input.destinationStateCode ??
          null,
        placeOfSupplyStateCode:
          input.placeOfSupplyStateCode ??
          null,
      };

      const response =
        await this.statutoryAdapter
          .determine({
            sourceModule: "FINANCE",
            sourceLineId:
              firstLine.lineId ??
              undefined,
            classificationSystem,
            classificationCode,
            effectiveOn:
              input.context.transactionDate,
            description:
              firstLine.description ??
              undefined,
            supplyType:
  input.sourceStateCode &&
  input.destinationStateCode &&
  input.sourceStateCode !==
    input.destinationStateCode
    ? "INTER_STATE"
    : input.sourceStateCode === "97" ||
        input.sourceStateCode === "99"
      ? "UNION_TERRITORY"
      : "INTRA_STATE",
            reverseCharge:
              firstLine.taxTreatment ===
                "REVERSE_CHARGE"
                ? true
                : undefined,
            includeWildcardCandidates:
              true,
            facts,
          });

      const determination =
        response.determination;

      if (
        determination.status ===
          "UNRESOLVED_CONDITIONS" ||
        determination.status ===
          "MULTIPLE_CANDIDATES"
      ) {
        const missingFacts =
          determination.missingFacts
            .join(", ");

        const details = [
          determination.status,
          missingFacts
            ? `Missing facts: ${missingFacts}`
            : null,
          ...determination.warnings,
        ]
          .filter(
            (value):
              value is string =>
                Boolean(value),
          )
          .join(" | ");

        throw new Error(
          details ||
            "NOT_CONFIGURED_OR_MANUAL_REVIEW",
        );
      }

      if (
        determination.status !==
          "DETERMINED" ||
        !determination.selected
      ) {
        throw new Error(
          "NOT_CONFIGURED_OR_MANUAL_REVIEW",
        );
      }

      const selected =
        determination.selected;

      const gstRate =
        Number(
          selected.totalGstRate ?? 0,
        );

      const rate = {
        rateCode:
          selected.sourceRecordId ||
          `INDIA_GST_ACTIVE_${selected.recordSequence}`,
        rateName:
          `GST Rate ${gstRate}%`,
        countryCode:
          input.context.countryCode,
        lawCode:
          input.context.lawCode,
        lawVersion:
          input.context.lawVersion,
        gstRate,
        breakup: {
          cgstRate:
            Number(
              selected.cgstRate ?? 0,
            ),
          sgstRate:
            Number(
              selected.sgstRate ?? 0,
            ),
          igstRate:
            Number(
              selected.igstRate ?? 0,
            ),
          utgstRate:
            Number(
              selected.utgstRate ?? 0,
            ),
          cessRate:
            Number(
              selected.cessRate ?? 0,
            ),
        },
        source: {
          notificationAssetId:
            determination.activationId ??
            "",
          notificationNumber:
            selected.notificationNumber,
          schedule:
            selected.scheduleCode ??
            undefined,
          serialNumber:
            selected
              .notificationSerialNumber ??
            undefined,
          effectiveFrom:
            selected.effectiveFrom ??
            active.effectiveFrom,
          effectiveTo:
            selected.effectiveTo ??
            null,
        },
        exemption:
          selected.taxability ===
            "EXEMPT" ||
          selected.taxability ===
            "NIL_RATED",
        reverseChargeApplicable:
          selected
            .reverseChargeApplicable ===
          true,
        compositionApplicable:
          input.supplier
            ?.isCompositionDealer ===
          true,
        metadata: {
          source:
            "ACTIVE_INDIA_GST_STATUTORY_ACTIVATION",
          activationId:
            determination.activationId,
          sourceDatasetId:
            active.sourceDatasetId,
          sourceVersion:
            active.sourceVersion,
          activationLawVersion:
            active.lawVersion,
          classificationSystem:
            determination
              .classificationSystem,
          classificationCode:
            determination
              .classificationCode,
          sourceRecordId:
            selected.sourceRecordId,
          recordSequence:
            selected.recordSequence,
          rateEntryType:
            selected.rateEntryType,
          taxability:
            selected.taxability,
          notificationDate:
            selected.notificationDate,
          notificationEntryDescription:
            selected
              .notificationEntryDescription,
          inputTaxCreditAllowed:
            selected
              .inputTaxCreditAllowed,
          reverseChargeCategory:
            selected
              .reverseChargeCategory,
          determinationExplanation:
            determination.explanation,
          determinationWarnings:
            determination.warnings,
        },
      };

      return {
        ...context,
        stages: {
          ...context.stages,
          rate,
        },
        metadata: {
          ...context.metadata,
          rateSource:
            "ACTIVE_INDIA_GST_STATUTORY_ACTIVATION",
          rateInput: {
            hsnOrSac:
              firstLine.hsnOrSac ??
              null,
            itemType:
              firstLine.itemType ??
              null,
          },
        },
      };
    }

    const service =
      new RateDeterminationService();

    const rateInput = {
      context:
        input.context,
      transaction: {
        itemType:
          firstLine.itemType,
        description:
          firstLine.description ??
          "",
        hsnSacCode:
          firstLine.hsnOrSac ??
          undefined,
        hsn:
          firstLine.itemType ===
          "GOODS"
            ? firstLine.hsnOrSac ??
              undefined
            : undefined,
        sac:
          firstLine.itemType ===
          "SERVICES"
            ? firstLine.hsnOrSac ??
              undefined
            : undefined,
        cessApplicable:
          false,
        isComposition:
          input.supplier
            ?.isCompositionDealer ===
          true,
      },
    } as unknown as Parameters<
      RateDeterminationService["determine"]
    >[0];

    const rate =
      await service.determine(
        rateInput,
      );

    return {
      ...context,
      stages: {
        ...context.stages,
        rate,
      },
      metadata: {
        ...context.metadata,
        rateSource:
          "LEGACY_RATE_PROVIDER",
        rateInput: {
          hsnOrSac:
            firstLine.hsnOrSac ??
            null,
          itemType:
            firstLine.itemType ??
            null,
        },
      },
    };
  }
}
