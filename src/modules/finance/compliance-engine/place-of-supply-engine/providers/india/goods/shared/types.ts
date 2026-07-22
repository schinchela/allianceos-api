import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
  TaxType,
} from "../../../../entities";

export type DecisionTraceType =
  | "FACT"
  | "RULE"
  | "DECISION"
  | "WARNING";

export interface DecisionTraceStep {
  step: number;
  type: DecisionTraceType;
  code: string;
  message: string;
  metadata?: Record<string, unknown>;
}

export type GoodsPlaceOfSupplyRule =
  | "GOODS_IMPORT"
  | "GOODS_EXPORT"
  | "BILL_TO_SHIP_TO"
  | "GOODS_MOVEMENT"
  | "GOODS_NO_MOVEMENT"
  | "INSTALLATION"
  | "ONBOARD_CONVEYANCE"
  | "SEZ_SUPPLY"
  | "HIGH_SEAS"
  | "MERCHANT_TRADE"
  | "JOB_WORK"
  | "DEEMED_EXPORT";

export interface GoodsRuleDecision {
  matched: boolean;
  ruleCode: GoodsPlaceOfSupplyRule;
  placeOfSupplyState?: string | null;
  placeOfSupplyCountry: string;
  intraState: boolean;
  interState: boolean;
  taxTypes: TaxType[];
  explanation: string;
  trace: DecisionTraceStep[];
  sectionReference: string;
  notificationReference?: string | null;
  reverseCharge?: boolean;
  zeroRated?: boolean;
  exportSupply?: boolean;
  importSupply?: boolean;
  sezSupply?: boolean;
}

export interface GoodsPlaceOfSupplyRuleProvider {
  readonly ruleCode: GoodsPlaceOfSupplyRule;
  readonly priority: number;

  applies(context: PlaceOfSupplyContext): boolean;

  execute(context: PlaceOfSupplyContext): GoodsRuleDecision;
}

export type GoodsRuleFn = (
  context: PlaceOfSupplyContext,
) => GoodsRuleDecision | null;

export type GoodsResultMapper = (
  decision: GoodsRuleDecision,
) => PlaceOfSupplyResult;