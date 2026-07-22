import { countryEngineManifest } from "./manifest/country.manifest";
import { indiaAdapter } from "./adapters/india/india.adapter";
import { countryRegistry } from "./registry/countryRegistry";

let registered = false;

export function registerCountryEngine(): void {
  if (registered) {
    return;
  }

  if (!countryRegistry.has(indiaAdapter.country.code)) {
    countryRegistry.register(indiaAdapter);
  }

  registered = true;
}