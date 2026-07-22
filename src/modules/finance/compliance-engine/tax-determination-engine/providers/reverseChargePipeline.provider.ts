import type {
  TaxPipelineProvider,
} from "./taxPipeline.provider";

import type {
  TaxDeterminationContext,
} from "../entities";

import {
  ReverseChargeService,
} from "../../reverse-charge-engine";

export class ReverseChargePipelineProvider
  implements TaxPipelineProvider
{
  readonly providerCode =
    "REVERSE_CHARGE_PIPELINE_PROVIDER";

  readonly stageCode =
    "055_REVERSE_CHARGE";

  readonly order = 55;

  private readonly service =
    new ReverseChargeService();

  async execute(
    context: TaxDeterminationContext,
  ): Promise<TaxDeterminationContext> {

    const input = context.input;
    const firstLine = input.lines[0];

    const reverseChargeInput = {
      context: input.context,

      transaction: {
        supplyType:
          firstLine.itemType === "SERVICES"
            ? "SERVICES"
            : "GOODS",

        itemType:
          firstLine.itemType === "SERVICES"
            ? "SERVICE"
            : "GOODS",

        description:
          firstLine.description ?? "",

        sac:
          firstLine.itemType === "SERVICES"
            ? firstLine.hsnOrSac ?? undefined
            : undefined,

        hsn:
          firstLine.itemType === "GOODS"
            ? firstLine.hsnOrSac ?? undefined
            : undefined,

        supplierType:
          (firstLine.metadata?.supplierType as string | undefined) ??
          (input.metadata?.supplierType as string | undefined),

        recipientType:
          (firstLine.metadata?.recipientType as string | undefined) ??
          (input.metadata?.recipientType as string | undefined),

        supplierCountryCode:
          input.supplier?.countryCode,

        recipientCountryCode:
          input.recipient?.countryCode,

        supplierRegistrationStatus:
          input.supplier?.isRegistered
            ? "REGISTERED"
            : "UNREGISTERED",

        recipientRegistrationStatus:
          input.recipient?.isRegistered
            ? "REGISTERED"
            : "UNREGISTERED",

        importOfServices:
          input.transactionType === "IMPORT" &&
          firstLine.itemType === "SERVICES",

        importOfGoods:
          input.transactionType === "IMPORT" &&
          firstLine.itemType === "GOODS",

        reverseCharge:
          (input.metadata?.isReverseCharge as boolean | undefined) ??
          false,
      },
    } as unknown as Parameters<
      ReverseChargeService["determine"]
    >[0];

    context.stages.reverseCharge =
      await this.service.determine(
        reverseChargeInput,
      );

    return context;
  }
}