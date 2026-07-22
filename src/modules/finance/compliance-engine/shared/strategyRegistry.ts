/**
 * AllianceOS Finance
 * Compliance Engine
 *
 * File:
 * strategyRegistry.ts
 *
 * Generic Strategy Registry
 */

export class StrategyRegistry<TKey, TStrategy> {
  private readonly strategies =
    new Map<TKey, TStrategy>();

  register(
    key: TKey,
    strategy: TStrategy,
  ): void {
    this.strategies.set(
      key,
      strategy,
    );
  }

  get(key: TKey): TStrategy {
    const strategy =
      this.strategies.get(key);

    if (!strategy) {
      throw new Error(
        `No strategy registered for '${String(key)}'.`,
      );
    }

    return strategy;
  }

  has(key: TKey): boolean {
    return this.strategies.has(key);
  }

  keys(): TKey[] {
    return Array.from(
      this.strategies.keys(),
    );
  }

  values(): TStrategy[] {
    return Array.from(
      this.strategies.values(),
    );
  }

  entries(): Array<[TKey, TStrategy]> {
    return Array.from(
      this.strategies.entries(),
    );
  }
}