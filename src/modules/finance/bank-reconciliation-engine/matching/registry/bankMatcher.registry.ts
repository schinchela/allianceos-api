import type { BankMatcher } from "../entities";

export class BankMatcherRegistry {
  private readonly matchers = new Map<string, BankMatcher>();

  register(matcher: BankMatcher): void {
    if (this.matchers.has(matcher.code)) {
      throw new Error(`Bank matcher already registered: ${matcher.code}`);
    }

    this.matchers.set(matcher.code, matcher);
  }

  list(): BankMatcher[] {
    return Array.from(this.matchers.values());
  }

  clear(): void {
    this.matchers.clear();
  }
}

export function createBankMatcherRegistry(
  matchers: BankMatcher[],
): BankMatcherRegistry {
  const registry = new BankMatcherRegistry();

  for (const matcher of matchers) {
    registry.register(matcher);
  }

  return registry;
}