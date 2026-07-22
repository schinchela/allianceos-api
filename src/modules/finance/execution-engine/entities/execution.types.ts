import type {
  DecisionInstruction,
  DecisionPlan,
} from "../../decision-engine";

export type ExecutionInstructionStatus =
  | "PENDING"
  | "EXECUTED"
  | "FAILED"
  | "SKIPPED";

export interface ExecutionInstructionResult {
  instructionId: string;
  action: string;
  targetEngine: string;
  mandatory: boolean;
  status: ExecutionInstructionStatus;
  message: string;
  output?: Record<string, unknown>;
}

export interface ExecuteDecisionPlanInput {
  organizationId: string;
  financialYearId: string;
  sourceEngine: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  plan: DecisionPlan;
}

export interface ExecutionResult {
  sourceEngine: string;
  sourceDocumentType: string;
  sourceDocumentId: string;
  mandatoryResults: ExecutionInstructionResult[];
  optionalResults: ExecutionInstructionResult[];
  failedMandatoryInstructions: DecisionInstruction[];
  success: boolean;
}