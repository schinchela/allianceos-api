import type { BusinessDecisionInput, DecisionPlan } from "../entities";
import { DecisionRegistry } from "../registry";

export class DecisionRules {
  constructor(private readonly registry = new DecisionRegistry()) {}

  evaluate(input: BusinessDecisionInput): DecisionPlan {
    return this.registry.evaluate(input);
  }
}