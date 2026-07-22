import type { EngineManifest } from "../types/engine.types";

export class EngineRegistry {
  private readonly engines = new Map<string, EngineManifest>();

  register(engine: EngineManifest): void {
    if (this.engines.has(engine.key)) {
      throw new Error(`Engine '${engine.key}' is already registered.`);
    }

    this.engines.set(engine.key, engine);
  }

  unregister(key: string): void {
    this.engines.delete(key);
  }

  get(key: string): EngineManifest | undefined {
    return this.engines.get(key);
  }

  has(key: string): boolean {
    return this.engines.has(key);
  }

  list(): EngineManifest[] {
    return [...this.engines.values()].sort((a, b) =>
      a.code.localeCompare(b.code),
    );
  }

  clear(): void {
    this.engines.clear();
  }
}

export const engineRegistry = new EngineRegistry();