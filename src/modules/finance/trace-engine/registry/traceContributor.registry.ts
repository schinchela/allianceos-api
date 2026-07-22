import type { TraceContributor } from "../contributors";

export class TraceContributorRegistry {
  private readonly contributors = new Map<string, TraceContributor>();

  register(contributor: TraceContributor): void {
    if (this.contributors.has(contributor.code)) {
      throw new Error(
        `Trace contributor is already registered: ${contributor.code}`,
      );
    }

    this.contributors.set(contributor.code, contributor);
  }

  list(): TraceContributor[] {
    return Array.from(this.contributors.values());
  }

  clear(): void {
    this.contributors.clear();
  }
}

export function createTraceContributorRegistry(
  contributors: TraceContributor[],
): TraceContributorRegistry {
  const registry = new TraceContributorRegistry();

  for (const contributor of contributors) {
    registry.register(contributor);
  }

  return registry;
}