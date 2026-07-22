import type { BusinessContext } from "../../../../kernel";
import type { DecisionInstruction } from "../../decision-engine";
import type { ExecutionInstructionResult } from "../entities";

export interface ExecutionProvider {
  targetEngine: string;

  canExecute(instruction: DecisionInstruction): boolean;

  execute(
    context: BusinessContext,
    instruction: DecisionInstruction,
  ): Promise<ExecutionInstructionResult>;
}