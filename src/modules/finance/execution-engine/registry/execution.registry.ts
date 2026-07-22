import type { DecisionInstruction } from "../../decision-engine";
import type { ExecutionProvider } from "../providers";
import {
  ObligationExecutionProvider,
  SettlementExecutionProvider,
} from "../providers";

export class ExecutionRegistry {
  private readonly providers: ExecutionProvider[];

  constructor(db: D1Database) {
    this.providers = [
      new ObligationExecutionProvider(db),
      new SettlementExecutionProvider(db),
    ];
  }

  resolve(instruction: DecisionInstruction): ExecutionProvider | null {
    return (
      this.providers.find((provider) =>
        provider.canExecute(instruction),
      ) ?? null
    );
  }
}