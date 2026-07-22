import type {
  IndiaGstClassificationExpression,
  IndiaGstClassificationExpressionType,
} from "../contracts/indiaGstStatutorySourceRecord.types.js";

export interface IndiaGstClassificationParseResult {
  expression: IndiaGstClassificationExpression;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  warnings: string[];
}

export interface IndiaGstCodeToken {
  raw: string;
  normalized: string;
  excluded: boolean;
}

export type IndiaGstExpressionType =
  IndiaGstClassificationExpressionType;
