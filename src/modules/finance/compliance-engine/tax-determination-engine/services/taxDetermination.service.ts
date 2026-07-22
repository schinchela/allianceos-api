import type {
  ComplianceCalculationInput,
} from "../../entities";

import type {
  TaxDeterminationResult,
} from "../entities";

import {
  bootstrapTaxPipelineRegistry,
} from "../registry";

import {
  TaxPipelineService,
} from "./taxPipeline.service";

export class TaxDeterminationService {
  constructor(
    db?: D1Database,
    private readonly pipelineService =
      new TaxPipelineService(),
  ) {
    bootstrapTaxPipelineRegistry(db);
  }

  async determine(
    input: ComplianceCalculationInput,
  ): Promise<TaxDeterminationResult> {
    const context =
      await this.pipelineService.execute({
        input,
        stages: {},
        metadata: {},
      });

    return {
      placeOfSupply:
        context.stages.placeOfSupply!,
      natureOfSupply:
        context.stages.natureOfSupply,
      rate:
        context.stages.rate!,
      valuation:
        context.stages.valuation!,
      reverseCharge:
        context.stages.reverseCharge!,
      calculation:
        context.stages.calculation!,
      itc:
        context.stages.itc!,
      reporting:
        context.stages.reporting!,
      eInvoice:
        context.stages.eInvoice!,
      transportCompliance:
        context.stages.transportCompliance!,
    };
  }

  listPipelineStages() {
    bootstrapTaxPipelineRegistry();

    return this.pipelineService
      .listStages();
  }
}
