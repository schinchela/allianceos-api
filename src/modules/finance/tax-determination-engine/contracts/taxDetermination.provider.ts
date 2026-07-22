import type {
  TaxDeterminationRequest,
  TaxDeterminationResult,
} from "./taxDetermination.types";

export interface TaxDeterminationProvider {
  readonly providerCode: string;
  readonly jurisdictionCode: string;
  readonly taxRegimeCode: string;

  supports(
    request: TaxDeterminationRequest,
  ): boolean;

  determine(
    request: TaxDeterminationRequest,
  ): Promise<TaxDeterminationResult>;
}
