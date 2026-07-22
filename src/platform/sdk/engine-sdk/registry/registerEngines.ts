import { registerFinanceEngine } from "../../../../modules/finance/manifest";

import { addressEngineManifest } from "../../../../modules/core/address/manifest";
import { contactEngineManifest } from "../../../../modules/core/contact/manifest";
import { registerPartyEngine } from "../../../../modules/core/party/manifest";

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
  // registerTaxRegistrationEngine();
  // registerBankAccountEngine();
  // registerDocumentEngine();
}