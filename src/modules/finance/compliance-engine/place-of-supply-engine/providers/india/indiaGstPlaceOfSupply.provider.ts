import { DecisionGraphService } from "../../../decision-graph";

import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../../entities";

import type {
  PlaceOfSupplyProvider,
  PlaceOfSupplyProviderInfo,
} from "../placeOfSupply.provider";

import { indiaGstGoodsPlaceOfSupplyGraph } from "./goods.graph";
import { determineServicesPlaceOfSupply } from "./services";

export class IndiaGstPlaceOfSupplyProvider implements PlaceOfSupplyProvider {
  private readonly graphService = new DecisionGraphService();

  readonly info: PlaceOfSupplyProviderInfo = {
    providerCode: "INDIA_GST_POS_2017",
    providerName: "India GST Place of Supply Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(context: PlaceOfSupplyContext): boolean {
    return (
      context.lawCode === "INDIA_GST" &&
      context.lawVersion === "2017" &&
      (
        context.supplier.countryCode === "IN" ||
        context.recipient.countryCode === "IN" ||
        context.isImport ||
        context.isExport
      )
    );
  }

  async determine(
    context: PlaceOfSupplyContext,
  ): Promise<PlaceOfSupplyResult> {
    if (context.supplyType === "GOODS") {
      const execution = this.graphService.execute(
        indiaGstGoodsPlaceOfSupplyGraph,
        context,
      );

      return {
        ...execution.result,
        trace: [
          ...execution.trace.map(
            (step) =>
              `${step.step}. [GRAPH] ${step.nodeCode}: ${step.message}`,
          ),
          ...execution.result.trace,
        ],
      };
    }

    if (context.supplyType === "SERVICES") {
      return determineServicesPlaceOfSupply(context);
    }

    return {
      placeOfSupplyState: context.recipient.stateCode ?? null,
      placeOfSupplyCountry: context.recipient.countryCode,
      intraState: false,
      interState: false,
      taxTypes: ["NONE"],
      reverseCharge: false,
      zeroRated: false,
      exportSupply: false,
      importSupply: false,
      sezSupply: false,
      ruleCode: "SUPPLY_TYPE_UNSUPPORTED",
      sectionReference: null,
      notificationReference: null,
      explanation: "Unsupported supply type for India GST place-of-supply provider.",
      trace: [
        "1. [WARNING] SUPPLY_TYPE_UNSUPPORTED: Supply type is not supported.",
      ],
    };
  }
}