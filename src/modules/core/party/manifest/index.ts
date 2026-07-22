import { engineRegistry } from "../../engine-sdk";
import { partyEngineManifest } from "./party.engine";

let initialized = false;

export function registerPartyEngine(): void {
  if (initialized) return;

  engineRegistry.register(partyEngineManifest);
  initialized = true;
}

export { partyEngineManifest };