import type {
  IndiaDirectTaxWithholdingCode,
} from "../providers/india/data";

import type {
  ReliefResult,
} from "./relief.result";

import type {
  ReliefContext,
} from "./relief.types";

export interface ReliefStrategy {
  evaluate(
    legislation: IndiaDirectTaxWithholdingCode,
    context: ReliefContext,
  ): ReliefResult;
}