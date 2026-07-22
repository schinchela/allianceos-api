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

export type ServicesPlaceOfSupplyRule =
  | "GENERAL_DOMESTIC"
  | "IMMOVABLE_PROPERTY"
  | "RESTAURANT"
  | "TRAINING"
  | "ADMISSION"
  | "EVENT_ORGANISATION"
  | "GOODS_TRANSPORT"
  | "PASSENGER_TRANSPORT"
  | "ONBOARD_SERVICE"
  | "TELECOM"
  | "BANKING"
  | "INSURANCE"
  | "GOVERNMENT_ADVERTISEMENT"
  | "GENERAL_INTERNATIONAL"
  | "PERFORMANCE"
  | "INTERNATIONAL_IMMOVABLE"
  | "INTERNATIONAL_ADMISSION"
  | "MULTIPLE_LOCATION"
  | "TAXABLE_TERRITORY"
  | "INTERMEDIARY"
  | "INTERNATIONAL_GOODS_TRANSPORT"
  | "INTERNATIONAL_PASSENGER"
  | "INTERNATIONAL_ONBOARD"
  | "OIDAR"
  | "GOVERNMENT_NOTIFIED"
  | "EXPORT_SERVICE"
  | "IMPORT_SERVICE"
  | "CROSS_BORDER_GENERAL"
  | "CROSS_BORDER_PERFORMANCE"
  | "CROSS_BORDER_IMMOVABLE_PROPERTY"
  | "CROSS_BORDER_EVENT"
  | "CROSS_BORDER_INTERMEDIARY"
  | "CROSS_BORDER_OIDAR"
  | "CROSS_BORDER_BANKING"
  | "CROSS_BORDER_TRANSPORT_HIRE"
  | "CROSS_BORDER_GOODS_TRANSPORT"
  | "CROSS_BORDER_PASSENGER_TRANSPORT"
  | "CROSS_BORDER_ONBOARD_SERVICE"
  | "CROSS_BORDER_MULTIPLE_LOCATION"  
  | "SEZ_SERVICE";

export interface ServicesRuleDecision {
  matched: boolean;
  ruleCode: ServicesPlaceOfSupplyRule;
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

export interface ServicesPlaceOfSupplyRuleProvider {
  readonly ruleCode: ServicesPlaceOfSupplyRule;
  readonly priority: number;

  applies(context: PlaceOfSupplyContext): boolean;

  execute(context: PlaceOfSupplyContext): ServicesRuleDecision;
}

export type ServicesResultMapper = (
  decision: ServicesRuleDecision,
) => PlaceOfSupplyResult;