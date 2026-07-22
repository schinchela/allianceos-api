import type { BusinessContext } from "../../../../kernel";
import { ObligationRepository } from "../../obligation-engine/repositories";
import type { DecisionInstruction } from "../../decision-engine";
import { SettlementAllocationService } from "../../settlement-engine/services";
import { SettlementExecutor } from "../../settlement-engine";
import { SettlementRepository } from "../../settlement-engine/repositories";
import type { ExecutionInstructionResult } from "../entities";
import type { ExecutionProvider } from "./execution.provider";

export class SettlementExecutionProvider implements ExecutionProvider {
  readonly targetEngine = "settlement-engine";

  constructor(
    private readonly db: D1Database,
  ) {}

  canExecute(instruction: DecisionInstruction): boolean {
    return (
      instruction.targetEngine === "settlement-engine" &&
      instruction.action === "CREATE_SETTLEMENT"
    );
  }

  async execute(
    context: BusinessContext,
    instruction: DecisionInstruction,
  ): Promise<ExecutionInstructionResult> {

    

    const executor = new SettlementExecutor(
      new SettlementRepository(this.db),
      new ObligationRepository(this.db),
      new SettlementAllocationService(this.db),
    );

    const result = await executor.execute(
      context,
      instruction.payload as any,
    );

    
    return {
      instructionId: instruction.id,
      action: instruction.action,
      targetEngine: instruction.targetEngine,
      mandatory: instruction.mandatory,
      status: result.success ? "EXECUTED" : "FAILED",
      message: result.success
        ? "Settlement instruction executed."
        : result.issues[0]?.message ??
          "Settlement execution failed.",
      output: result.data
        ? {
            settlement: result.data,
          }
        : undefined,
    };
  }
}