import {
  EInvoicePipelineProvider,
  ItcEligibilityPipelineProvider,
  NatureOfSupplyPipelineProvider,
  PlaceOfSupplyPipelineProvider,
  RateDeterminationPipelineProvider,
  ReportingMappingPipelineProvider,
  ReverseChargePipelineProvider,
  TaxCalculationPipelineProvider,
  TransportCompliancePipelineProvider,
  ValuationPipelineProvider,
} from "../providers";

import {
  taxPipelineRegistry,
} from "./taxPipeline.registry";

let bootstrapped = false;

export function bootstrapTaxPipelineRegistry(
  db?: D1Database,
): void {
  if (bootstrapped) {
    return;
  }

  taxPipelineRegistry.register(
    new PlaceOfSupplyPipelineProvider(),
  );

  taxPipelineRegistry.register(
    new NatureOfSupplyPipelineProvider(),
  );

  taxPipelineRegistry.register(
    new RateDeterminationPipelineProvider(
      db,
    ),
  );

  taxPipelineRegistry.register(
    new ValuationPipelineProvider(),
  );

  taxPipelineRegistry.register(
    new ReverseChargePipelineProvider(),
  );

  taxPipelineRegistry.register(
    new TaxCalculationPipelineProvider(),
  );

  taxPipelineRegistry.register(
    new ItcEligibilityPipelineProvider(),
  );

  taxPipelineRegistry.register(
    new ReportingMappingPipelineProvider(),
  );

  taxPipelineRegistry.register(
    new EInvoicePipelineProvider(),
  );

  taxPipelineRegistry.register(
    new TransportCompliancePipelineProvider(),
  );

  bootstrapped = true;
}
