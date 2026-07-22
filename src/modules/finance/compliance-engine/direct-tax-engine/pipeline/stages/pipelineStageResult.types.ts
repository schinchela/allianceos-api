/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Pipeline
 *
 * File:
 * pipelineStageResult.types.ts
 *
 * Package:
 * DTX-048A
 */

export interface PipelineTraceEntry {
  stage: string;

  startedAt: string;

  completedAt: string;

  success: boolean;

  message: string;

  metadata?: Record<string, unknown>;
}