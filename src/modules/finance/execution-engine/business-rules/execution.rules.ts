import type {
  DecisionInstruction,
} from "../../decision-engine";

export class ExecutionRules {
  static mandatory(
    instructions: DecisionInstruction[],
  ): DecisionInstruction[] {
    return instructions.filter((x) => x.mandatory);
  }

  static optional(
    instructions: DecisionInstruction[],
  ): DecisionInstruction[] {
    return instructions.filter((x) => !x.mandatory);
  }
}