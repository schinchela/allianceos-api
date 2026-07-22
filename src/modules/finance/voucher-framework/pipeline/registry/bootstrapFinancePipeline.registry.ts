import {
  DecisionPipelineProvider,
  DirectTaxPipelineProvider,
  ExecutionPipelineProvider,
  IndirectTaxPipelineProvider,
  LedgerPipelineProvider,
  NoopFinancePipelineProvider,
  ObligationPipelineProvider,
  PostingPipelineProvider,
  ReportingPipelineProvider,
  SettlementPipelineProvider,
} from "../providers";

import {
  financePipelineRegistry,
} from "./financePipeline.registry";

let bootstrapped = false;

export function bootstrapFinancePipelineRegistry(): void {
  if (bootstrapped) {
    return;
  }

  financePipelineRegistry.register(
    new DecisionPipelineProvider(),
  );

  financePipelineRegistry.register(
    new ObligationPipelineProvider(),
  );

  financePipelineRegistry.register(
    new SettlementPipelineProvider(),
  );

  financePipelineRegistry.register(
    new ExecutionPipelineProvider(),
  );

  financePipelineRegistry.register(
    new DirectTaxPipelineProvider(),
  );

  financePipelineRegistry.register(
    new IndirectTaxPipelineProvider(),
  );

  financePipelineRegistry.register(
    new PostingPipelineProvider(),
  );

  financePipelineRegistry.register(
    new LedgerPipelineProvider(),
  );

  financePipelineRegistry.register(
    new ReportingPipelineProvider(),
  );

  financePipelineRegistry.register(
    new NoopFinancePipelineProvider("inventory"),
  );

  bootstrapped = true;
}