import { randomUUID } from "crypto";

import { BaseExecutor, type BusinessContext } from "../../../../kernel";
import { DecisionRules } from "../business-rules";
import type {
  BusinessDecisionInput,
  BusinessDecisionResult,
} from "../entities";
import { DecisionEvents } from "../events";
import { DecisionValidator } from "../validators";

export class DecisionExecutor extends BaseExecutor<
  BusinessDecisionInput,
  BusinessDecisionResult
> {
  constructor(private readonly rules = new DecisionRules()) {
    super();
  }

  protected async onExecute(
    context: BusinessContext,
    command: BusinessDecisionInput,
  ): Promise<BusinessDecisionResult> {
    DecisionValidator.validateEvaluate(command);

    const plan = this.rules.evaluate(command);

    this.addEvent({
      id: randomUUID(),
      engine: "decision-engine",
      type: DecisionEvents.COMPLETED,
      documentType: command.sourceDocumentType,
      documentId: command.sourceDocumentId,
      occurredAt: context.timestamp,
      payload: {
        mandatoryInstructionCount: plan.mandatoryInstructions.length,
        optionalInstructionCount: plan.optionalInstructions.length,
      },
    });

    this.explain(
      context,
      "DECISION_PLAN_CREATED",
      `${plan.mandatoryInstructions.length} mandatory and ${plan.optionalInstructions.length} optional instruction(s) generated.`,
    );

    return {
      eventType: command.eventType,
      sourceEngine: command.sourceEngine,
      sourceDocumentType: command.sourceDocumentType,
      sourceDocumentId: command.sourceDocumentId,
      plan,
    };
  }
}