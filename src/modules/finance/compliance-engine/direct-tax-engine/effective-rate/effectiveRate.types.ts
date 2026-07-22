/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * effectiveRate.types.ts
 *
 * Package:
 * DTX-041
 */

import type {
  HigherRateResult,
} from "../higher-rate";

import type {
  ReliefResult,
} from "../relief";

import type {
  DirectTaxRateResult,
} from "../rate";

export interface EffectiveRateContext {
  rate: DirectTaxRateResult;

  relief?: ReliefResult | null;

  higherRate?: HigherRateResult | null;

  metadata?: Record<string, unknown>;
}