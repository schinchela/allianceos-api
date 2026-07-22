import type {
  TaxDeterminationRequest,
  TaxDeterminationResult,
} from "../contracts/taxDetermination.types";
import {
  TaxDeterminationProviderRegistry,
} from "../registry/taxDeterminationProvider.registry";

export class TaxDeterminationService {
  constructor(
    private readonly registry:
      TaxDeterminationProviderRegistry,
  ) {}

  async determine(
    request: TaxDeterminationRequest,
  ): Promise<TaxDeterminationResult> {
    validateRequest(request);

    const provider =
      this.registry.resolve(request);

    return provider.determine(request);
  }
}

function validateRequest(
  request: TaxDeterminationRequest,
): void {
  if (!request.jurisdictionCode?.trim()) {
    throw new Error(
      "jurisdictionCode is required.",
    );
  }

  if (!request.taxRegimeCode?.trim()) {
    throw new Error(
      "taxRegimeCode is required.",
    );
  }

  if (
    !request.classificationSystem?.trim()
  ) {
    throw new Error(
      "classificationSystem is required.",
    );
  }

  if (!request.classificationCode?.trim()) {
    throw new Error(
      "classificationCode is required.",
    );
  }

  if (
    !request.effectiveOn?.trim() ||
    Number.isNaN(
      Date.parse(request.effectiveOn),
    )
  ) {
    throw new Error(
      "effectiveOn must be a valid date.",
    );
  }
}
