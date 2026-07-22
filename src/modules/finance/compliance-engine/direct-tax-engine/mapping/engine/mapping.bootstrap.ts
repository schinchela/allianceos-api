import {
  DefaultStrategy,
  ExpenseStrategy,
  GSTStrategy,
  InventoryStrategy,
  LedgerGroupStrategy,
  LedgerStrategy,
  NarrationStrategy,
  PANStrategy,
  VendorStrategy,
} from "../strategies";

import {
  DirectTaxMappingEngine,
} from "./mapping.engine";

export const directTaxMappingEngine =
  new DirectTaxMappingEngine([
    new VendorStrategy(),
    new LedgerStrategy(),
    new LedgerGroupStrategy(),
    new ExpenseStrategy(),
    new InventoryStrategy(),
    new GSTStrategy(),
    new PANStrategy(),
    new NarrationStrategy(),
    new DefaultStrategy(),
  ]);