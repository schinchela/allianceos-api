import type {
  DirectTaxMapping,
} from "./mapping.types";

export interface DirectTaxMappingTraceEntry {
  mappingId?: string;

  mappingName?: string;

  mappingType?: string;

  matched: boolean;

  score: number;

  reason: string;
}

export interface DirectTaxMappingResult {
  matched: boolean;

  paymentNatureCode?: string;

  withholdingCode?: string;

  category?: string;

  taxDirection?: string;

  confidence: number;

  matchedMapping?: DirectTaxMapping;

  reason: string;

  trace: DirectTaxMappingTraceEntry[];

  metadata?: Record<string, unknown>;
}