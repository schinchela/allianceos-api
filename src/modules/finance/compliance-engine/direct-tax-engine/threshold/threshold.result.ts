/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * threshold.result.ts
 *
 * Package:
 * DTX-031
 */

export const ThresholdEvaluationStatuses = {
  NOT_EVALUATED: "NOT_EVALUATED",
  NOT_APPLICABLE: "NOT_APPLICABLE",
  THRESHOLD_SATISFIED: "THRESHOLD_SATISFIED",
  THRESHOLD_NOT_SATISFIED: "THRESHOLD_NOT_SATISFIED",
} as const;

export type ThresholdEvaluationStatus =
  typeof ThresholdEvaluationStatuses[keyof typeof ThresholdEvaluationStatuses];

export interface ThresholdEvaluationResult {
  status: ThresholdEvaluationStatus;

  applicable: boolean;

  thresholdSatisfied: boolean;

  thresholdAmount: number | null;

  taxableAmount: number;

  evaluatedAmount: number;

  reason: string;

  metadata?: Record<string, unknown>;
}