import type { BusinessContext } from "../../../../kernel";
import type { DecisionInstruction } from "../../decision-engine";
import { ObligationExecutor } from "../../obligation-engine";
import { ObligationRepository } from "../../obligation-engine/repositories";
import type { ExecutionInstructionResult } from "../entities";
import type { ExecutionProvider } from "./execution.provider";

export class ObligationExecutionProvider implements ExecutionProvider {
  readonly targetEngine = "obligation-engine";

  constructor(private readonly db: D1Database) {}

  canExecute(instruction: DecisionInstruction): boolean {
    return (
      instruction.targetEngine === this.targetEngine &&
      (instruction.action === "RAISE_OBLIGATION" ||
        instruction.action === "ADJUST_OBLIGATION")
    );
  }

  async execute(
    context: BusinessContext,
    instruction: DecisionInstruction,
  ): Promise<ExecutionInstructionResult> {
    const executor = new ObligationExecutor(
      new ObligationRepository(this.db),
    );

    const action =
      instruction.action === "RAISE_OBLIGATION" ? "RAISE" : "ADJUST";

    const result = await executor.execute(context, {
      action,
      input: instruction.payload as any,
    });

    return {
      instructionId: instruction.id,
      action: instruction.action,
      targetEngine: instruction.targetEngine,
      mandatory: instruction.mandatory,
      status: result.success ? "EXECUTED" : "FAILED",
      message: result.success
        ? "Obligation instruction executed."
        : result.issues[0]?.message || "Obligation execution failed.",
      output: result.data ? { obligation: result.data } : undefined,
    };
  }
}