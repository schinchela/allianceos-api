import { PlaceOfSupplyService } from "../../place-of-supply-engine";
import type { PlaceOfSupplyContext } from "../../place-of-supply-engine";
import type { TaxDeterminationContext } from "../entities";
import type { TaxPipelineProvider } from "./taxPipeline.provider";

function toPlaceOfSupplyContext(
  context: TaxDeterminationContext,
): PlaceOfSupplyContext {
  const input = context.input;

  const firstLine = input.lines?.[0];

const supplyType =
  firstLine?.itemType === "SERVICES"
    ? "SERVICES"
    : "GOODS";

  return {
    transactionDate: input.context.transactionDate,
    lawCode: input.context.lawCode,
    lawVersion: input.context.lawVersion,

    supplyType,

    supplyNature:
      input.transactionType === "EXPORT"
        ? "EXPORT"
        : input.transactionType === "IMPORT"
        ? "IMPORT"
        : "DOMESTIC",

    supplier: {
      registrationStatus: input.supplier?.isRegistered
        ? "REGISTERED"
        : "UNREGISTERED",
      gstin: input.supplier?.taxRegistrationNumber ?? null,
      stateCode: input.supplier?.stateCode ?? input.sourceStateCode ?? null,
      countryCode: input.supplier?.countryCode ?? input.context.countryCode,
    },

    recipient: {
      registrationStatus: input.recipient?.isRegistered
        ? "REGISTERED"
        : "UNREGISTERED",
      gstin: input.recipient?.taxRegistrationNumber ?? null,
      stateCode:
        input.recipient?.stateCode ??
        input.destinationStateCode ??
        input.placeOfSupplyStateCode ??
        null,
      countryCode: input.recipient?.countryCode ?? input.context.countryCode,
    },

    supplierAddress: {
      countryCode: input.supplier?.countryCode ?? input.context.countryCode,
      stateCode: input.supplier?.stateCode ?? input.sourceStateCode ?? null,
    },

    recipientAddress: {
      countryCode: input.recipient?.countryCode ?? input.context.countryCode,
      stateCode:
        input.recipient?.stateCode ??
        input.destinationStateCode ??
        input.placeOfSupplyStateCode ??
        null,
    },

    movementTo: input.destinationStateCode
      ? {
          countryCode: input.recipient?.countryCode ?? input.context.countryCode,
          stateCode: input.destinationStateCode,
        }
      : null,

    billTo: null,
    shipTo: null,

    isBillToShipTo: false,
    isImport: input.transactionType === "IMPORT",
    isExport: input.transactionType === "EXPORT",
    isSezSupply: !!input.recipient?.isSEZ || !!input.supplier?.isSEZ,
    isJobWork: false,
    isOidar: false,
    isBranchTransfer: false,
    isInstallationOrAssembly: false,
    isOnboardConveyance: false,
    isHighSeasSale: false,
    isMerchantTrade: false,
    isDeemedExport: false,
    isReverseCharge: false,
    isMixedSupply: false,
    isCompositeSupply: false,
    isB2B: !!input.recipient?.isRegistered,
    isB2C: !input.recipient?.isRegistered,
  };
}

export class PlaceOfSupplyPipelineProvider implements TaxPipelineProvider {
  readonly providerCode = "PLACE_OF_SUPPLY_PIPELINE_PROVIDER";
  readonly stageCode = "020_PLACE_OF_SUPPLY";

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {
    const trustedSupplyType =
      context.input.metadata
        ?.trustedSupplyType;

    if (
      context.input.metadata
        ?.trustedStatutoryDetermination ===
        true &&
      (
        trustedSupplyType ===
          "INTRA_STATE" ||
        trustedSupplyType ===
          "INTER_STATE" ||
        trustedSupplyType ===
          "UNION_TERRITORY"
      )
    ) {
      const intraState =
        trustedSupplyType !==
        "INTER_STATE";

      const taxTypes =
        trustedSupplyType ===
          "INTER_STATE"
          ? ["IGST"] as const
          : trustedSupplyType ===
              "UNION_TERRITORY"
            ? [
                "CGST",
                "UTGST",
              ] as const
            : [
                "CGST",
                "SGST",
              ] as const;

      return {
        ...context,
        stages: {
          ...context.stages,
          placeOfSupply: {
            placeOfSupplyState:
              context.input
                .placeOfSupplyStateCode ??
              context.input
                .destinationStateCode ??
              context.input
                .recipient
                ?.stateCode ??
              null,
            placeOfSupplyCountry:
              context.input
                .recipient
                ?.countryCode ??
              context.input
                .context
                .countryCode,
            intraState,
            interState:
              !intraState,
            taxTypes:
              [...taxTypes],
            reverseCharge:
              false,
            zeroRated:
              false,
            exportSupply:
              false,
            importSupply:
              false,
            sezSupply:
              false,
            ruleCode:
              "TRUSTED_STATUTORY_SNAPSHOT",
            sectionReference:
              null,
            notificationReference:
              null,
            explanation:
              "Nature of supply consumed from the immutable transaction statutory snapshot.",
            trace: [
              `Trusted statutory supply type: ${trustedSupplyType}.`,
            ],
          },
        },
        metadata: {
          ...context.metadata,
          trustedSupplyType,
          placeOfSupplySource:
            "IMMUTABLE_STATUTORY_SNAPSHOT",
        },
      };
    }

    const service = new PlaceOfSupplyService();
    const placeOfSupplyContext = toPlaceOfSupplyContext(context);
    const placeOfSupply = await service.determine(placeOfSupplyContext);

    return {
      ...context,
      stages: {
        ...context.stages,
        placeOfSupply,
      },
      metadata: {
        ...context.metadata,
        placeOfSupplyContext,
      },
    };
  }
}