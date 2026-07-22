import type {
  DecisionGraph,
} from "../../../decision-graph";

import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../../entities";

import { determineGoodsPlaceOfSupply } from "./goods.rules";

export const indiaGstGoodsPlaceOfSupplyGraph: DecisionGraph<
  PlaceOfSupplyContext,
  PlaceOfSupplyResult
> = {
  graphCode: "INDIA_GST_GOODS_POS_GRAPH",
  graphName: "India GST Goods Place of Supply Graph",
  startNodeCode: "START",
  nodes: [
    {
      nodeCode: "START",
      nodeType: "START",
      description: "Start India GST goods place-of-supply determination.",
      edges: [
        {
          edgeCode: "IS_GOODS",
          description: "Supply type is goods.",
          toNodeCode: "DETERMINE_GOODS_POS",
          condition: (context) => context.supplyType === "GOODS",
        },
      ],
    },
    {
      nodeCode: "DETERMINE_GOODS_POS",
      nodeType: "TERMINAL",
      description:
        "Determine goods place of supply using India GST goods rules.",
      resolve: (context) => determineGoodsPlaceOfSupply(context),
    },
  ],
};