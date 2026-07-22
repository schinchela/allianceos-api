import { registerFinanceEngine } from "../../../finance/manifest";

import { addressEngineManifest } from "../../address/manifest";
import { contactEngineManifest } from "../../contact/manifest";
import { registerPartyEngine } from "../../party/manifest";

import { engineRegistry } from "./engineRegistry";

export function registerEngines(): void {
  registerFinanceEngine();

  registerPartyEngine();

  if (!engineRegistry.has(addressEngineManifest.key)) {
    engineRegistry.register(addressEngineManifest);
  }

  if (!engineRegistry.has(contactEngineManifest.key)) {
    engineRegistry.register(contactEngineManifest);
  }

  // Future
}