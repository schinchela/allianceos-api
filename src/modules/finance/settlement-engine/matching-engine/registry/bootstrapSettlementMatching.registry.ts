import {
  DueDateSettlementMatchingProvider,
  FifoSettlementMatchingProvider,
  ManualSettlementMatchingProvider,
  ReferenceSettlementMatchingProvider,
  SpecificDocumentSettlementMatchingProvider,
} from "../providers";

import {
  settlementMatchingRegistry,
} from "./settlementMatching.registry";

let bootstrapped = false;

export function bootstrapSettlementMatchingRegistry(): void {
  if (bootstrapped) {
    return;
  }

  settlementMatchingRegistry.register(
    new ManualSettlementMatchingProvider(),
  );

  settlementMatchingRegistry.register(
    new FifoSettlementMatchingProvider(),
  );

  settlementMatchingRegistry.register(
    new DueDateSettlementMatchingProvider(),
  );

  settlementMatchingRegistry.register(
    new ReferenceSettlementMatchingProvider(),
  );

  settlementMatchingRegistry.register(
    new SpecificDocumentSettlementMatchingProvider(),
  );

  bootstrapped = true;
}