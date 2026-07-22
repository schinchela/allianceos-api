import { randomUUID } from "crypto";

import {
  BaseExecutor,
  type BusinessContext,
} from "../../../../kernel";

import type {
  DecisionInstruction,
} from "../../decision-engine";

import type {
  ExecuteDecisionPlanInput,
  ExecutionInstructionResult,
  ExecutionResult,
} from "../entities";

import { ExecutionEvents } from "../events";
import { ExecutionRegistry } from "../registry";
import { ExecutionValidator } from "../validators";

export class ExecutionExecutor extends BaseExecutor<
  ExecuteDecisionPlanInput,
  ExecutionResult
> {
  private readonly registry: ExecutionRegistry;

  constructor(
    db: D1Database,
  ) {
    super();

    this.registry = new ExecutionRegistry(db);
  }

  protected async onExecute(
    context: BusinessContext,
    command: ExecuteDecisionPlanInput,
  ): Promise<ExecutionResult> {

    ExecutionValidator.validate(command);

    const mandatoryResults: ExecutionInstructionResult[] = [];
    const optionalResults: ExecutionInstructionResult[] = [];
    const failedMandatoryInstructions: DecisionInstruction[] = [];

    for (const instruction of command.plan.mandatoryInstructions) {
      const result = await this.executeInstruction(
        context,
        instruction,
      );

      mandatoryResults.push(result);

      if (result.status === "FAILED") {
        failedMandatoryInstructions.push(instruction);
      }
    }

    for (const instruction of command.plan.optionalInstructions) {
      const result = await this.executeInstruction(
        context,
        instruction,
      );

      optionalResults.push(result);
    }

    const success =
      failedMandatoryInstructions.length === 0;

    this.addEvent({
      id: randomUUID(),

      engine: "execution-engine",

      type: success
        ? ExecutionEvents.COMPLETED
        : ExecutionEvents.FAILED,

      documentType: command.sourceDocumentType,

      documentId: command.sourceDocumentId,

      occurredAt: context.timestamp,

      payload: {
        mandatoryExecuted:
          mandatoryResults.length,

        optionalExecuted:
          optionalResults.length,

        mandatoryFailed:
          failedMandatoryInstructions.length,
      },
    });

    this.explain(
      context,
      "EXECUTION_COMPLETE",
      `${mandatoryResults.length} mandatory and ${optionalResults.length} optional instruction(s) processed.`,
    );

    return {
      sourceEngine: command.sourceEngine,

      sourceDocumentType:
        command.sourceDocumentType,

      sourceDocumentId:
        command.sourceDocumentId,

      mandatoryResults,

      optionalResults,

      failedMandatoryInstructions,

      success,
    };
  }

  private async executeInstruction(
    context: BusinessContext,
    instruction: DecisionInstruction,
  ): Promise<ExecutionInstructionResult> {

    const provider =
      this.registry.resolve(instruction);

    if (!provider) {
      return {
        instructionId: instruction.id,

        action: instruction.action,

        targetEngine: instruction.targetEngine,

        mandatory: instruction.mandatory,

        status: "SKIPPED",

        message:
          `No execution provider registered for '${instruction.targetEngine}'.`,
      };
    }

    return provider.execute(
      context,
      instruction,
    );
  }
}