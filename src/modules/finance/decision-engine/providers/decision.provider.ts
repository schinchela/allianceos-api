import type {
  BusinessDecisionInput,
  DecisionEventType,
  DecisionPlan,
} from "../entities";

export interface DecisionProvider {
  eventType: DecisionEventType;

  evaluate(input: BusinessDecisionInput): DecisionPlan;
}