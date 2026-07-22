/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * threshold.types.ts
 *
 * Package:
 * DTX-031
 */

export interface ThresholdEvaluationContext {
  amount: number;

  aggregateAmount?: number | null;

  monthlyAmount?: number | null;

  stampDutyValue?: number | null;

  currencyCode?: string | null;

  metadata?: Record<string, unknown>;
}