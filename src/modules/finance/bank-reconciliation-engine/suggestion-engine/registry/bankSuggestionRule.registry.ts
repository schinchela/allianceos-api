import type { BankSuggestionRule } from "../entities";

export class BankSuggestionRuleRegistry {
  private readonly rules = new Map<string, BankSuggestionRule>();

  register(rule: BankSuggestionRule): void {
    if (this.rules.has(rule.code)) {
      throw new Error(`Bank suggestion rule already registered: ${rule.code}`);
    }

    this.rules.set(rule.code, rule);
  }

  list(): BankSuggestionRule[] {
    return Array.from(this.rules.values());
  }

  clear(): void {
    this.rules.clear();
  }
}

export function createBankSuggestionRuleRegistry(
  rules: BankSuggestionRule[],
): BankSuggestionRuleRegistry {
  const registry = new BankSuggestionRuleRegistry();

  for (const rule of rules) {
    registry.register(rule);
  }

  return registry;
}