import {
  createIndiaGstRateDeterminationAdapter,
} from "../../india-gst-rate-engine/adapters/indiaGstRateDetermination.factory";
import {
  IndiaGstTaxDeterminationProvider,
} from "./indiaGstTaxDetermination.provider";
import {
  TaxDeterminationProviderRegistry,
} from "../registry/taxDeterminationProvider.registry";
import {
  TaxDeterminationService,
} from "../services/taxDetermination.service";

export function createTaxDeterminationService(
  db: D1Database,
): TaxDeterminationService {
  const registry =
    new TaxDeterminationProviderRegistry();

  registry.register(
    new IndiaGstTaxDeterminationProvider(
      createIndiaGstRateDeterminationAdapter(
        db,
      ),
    ),
  );

  return new TaxDeterminationService(
    registry,
  );
}
