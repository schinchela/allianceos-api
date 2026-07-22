import type { FinanceCapability } from "./FinanceCapability";

export interface FinanceModuleRegistration {
  moduleCode: string;
  moduleName: string;
  capabilities: FinanceCapability[];
  enabled: boolean;
}

export class FinanceModuleRegistry {
  private readonly modules = new Map<string, FinanceModuleRegistration>();

  register(module: FinanceModuleRegistration): void {
    this.modules.set(module.moduleCode, module);
  }

  get(moduleCode: string): FinanceModuleRegistration | null {
    return this.modules.get(moduleCode) ?? null;
  }

  list(): FinanceModuleRegistration[] {
    return Array.from(this.modules.values());
  }

  hasCapability(capability: FinanceCapability): boolean {
    return this.list().some(
      (module) => module.enabled && module.capabilities.includes(capability),
    );
  }

  clear(): void {
    this.modules.clear();
  }
}

export const financeModuleRegistry = new FinanceModuleRegistry();