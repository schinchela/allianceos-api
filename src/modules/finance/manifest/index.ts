import { engineRegistry } from "../../core/engine-sdk";
import { financeEngineManifest } from "./finance.engine";

let initialized = false;

/**
 * Registers the Finance Engine with the global Engine Registry.
 * Safe to call multiple times.
 */
export function registerFinanceEngine(): void {
  if (initialized) {
    return;
  }

  engineRegistry.register(financeEngineManifest);
  initialized = true;
}

export { financeEngineManifest };