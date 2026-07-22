import type {
  CreateStatutoryLiabilityInput,
} from "../entities";
import {
  StatutoryLiabilityRepository,
} from "../repositories/statutoryLiability.repository";

export class StatutoryLiabilityService {
  constructor(
    private readonly repository:
      StatutoryLiabilityRepository,
  ) {}

  create(params: {
    input: CreateStatutoryLiabilityInput;
    userId: string | null;
    sourceEngine?: string | null;
    sourceType?: string | null;
    sourceId?: string | null;
  }) {
    this.validate(params.input);

    return this.repository.create(params);
  }

  async publish(params: {
    input: CreateStatutoryLiabilityInput;
    userId: string | null;
  }) {
    this.validate(params.input);

    if (
      !params.input.sourceEngine?.trim() ||
      !params.input.sourceType?.trim() ||
      !params.input.sourceId?.trim()
    ) {
      throw new Error(
        "Provider publication requires sourceEngine, sourceType and sourceId.",
      );
    }

    return this.repository.publish(
      params,
    );
  }

  async publishBatch(params: {
    inputs:
      CreateStatutoryLiabilityInput[];
    userId: string | null;
  }) {
    if (!params.inputs.length) {
      throw new Error(
        "At least one statutory liability is required.",
      );
    }

    const results = [];

    for (const input of params.inputs) {
      results.push(
        await this.publish({
          input,
          userId: params.userId,
        }),
      );
    }

    return {
      publishedCount:
        results.length,
      createdCount:
        results.filter(
          (result) => result.created,
        ).length,
      updatedCount:
        results.filter(
          (result) => !result.created,
        ).length,
      liabilities:
        results.map(
          (result) =>
            result.liability,
        ),
    };
  }

  publicationEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    liabilityId: string;
  }) {
    return this.repository.publicationEvents(
      params,
    );
  }

  list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
    regime?: string | null;
  }) {
    return this.repository.list(params);
  }

  summary(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    return this.repository.summary(params);
  }

  private validate(
    input: CreateStatutoryLiabilityInput,
  ): void {
    const required = [
      input.organizationId,
      input.financialYearId,
      input.countryCode,
      input.regime,
      input.adapterCode,
      input.liabilityCode,
      input.liabilityName,
      input.periodFrom,
      input.periodTo,
      input.dueDate,
      input.currencyCode,
    ];

    if (
      required.some(
        (value) =>
          !String(value || "").trim(),
      )
    ) {
      throw new Error(
        "Statutory liability contains missing required fields.",
      );
    }

    if (
      Number(input.totalTaxAmount) < 0 ||
      Number(input.totalTaxableAmount) < 0
    ) {
      throw new Error(
        "Statutory liability amounts cannot be negative.",
      );
    }

    if (
      input.periodFrom >
      input.periodTo
    ) {
      throw new Error(
        "Statutory liability period is invalid.",
      );
    }
  }
}
