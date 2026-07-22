import type {
  PlaceOfSupplyContext,
  PlaceOfSupplyResult,
} from "../entities";

import { placeOfSupplyRegistry } from "../registry";
import { IndiaGstPlaceOfSupplyProvider } from "../providers";
import type { ComplianceDecision } from "../../entities";
import { toPlaceOfSupplyDecision } from "../utils";

let bootstrapped = false;

function bootstrapPlaceOfSupplyRegistry(): void {
  if (bootstrapped) return;

  placeOfSupplyRegistry.register(new IndiaGstPlaceOfSupplyProvider());

  bootstrapped = true;
}


export class PlaceOfSupplyService {
  constructor() {
    bootstrapPlaceOfSupplyRegistry();
  }

  async determine(
    context: PlaceOfSupplyContext,
  ): Promise<PlaceOfSupplyResult> {
    const provider = placeOfSupplyRegistry.resolve(context);

    return provider.determine(context);
  }

  listProviders() {
    bootstrapPlaceOfSupplyRegistry();

    return placeOfSupplyRegistry.list().map((provider) => provider.info);
  }
async determineDecision(
  context: PlaceOfSupplyContext,
): Promise<ComplianceDecision<PlaceOfSupplyResult>> {
  const result = await this.determine(context);

  return toPlaceOfSupplyDecision(context, result);
}

}