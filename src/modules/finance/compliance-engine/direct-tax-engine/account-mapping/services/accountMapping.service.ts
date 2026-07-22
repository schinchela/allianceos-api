import type {
  DirectTaxAccountMapping,
  DirectTaxAccountMappingSearchInput,
} from "../entities";

import type {
  DirectTaxAccountMappingRepository,
} from "../repository";

export interface CreateDirectTaxAccountMappingInput
  extends Omit<
    DirectTaxAccountMapping,
    "id" | "createdAt" | "updatedAt"
  > {
  id?: string;
}

function createId(): string {
  return `dtx_acc_map_${crypto
    .randomUUID()
    .replace(/-/g, "")}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

export class DirectTaxAccountMappingService {
  constructor(
    private readonly repository:
      DirectTaxAccountMappingRepository,
  ) {}

  async findApplicableMapping(
    input: DirectTaxAccountMappingSearchInput,
  ): Promise<DirectTaxAccountMapping | null> {
    return this.repository.findApplicableMapping(input);
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
  }): Promise<DirectTaxAccountMapping[]> {
    return this.repository.list(
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    );
  }

  async findById(
    id: string,
  ): Promise<DirectTaxAccountMapping | null> {
    return this.repository.findById(id);
  }

  async create(
    input: CreateDirectTaxAccountMappingInput,
  ): Promise<DirectTaxAccountMapping> {
    const timestamp = nowIso();

    const mapping: DirectTaxAccountMapping = {
      ...input,
      id: input.id ?? createId(),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    await this.repository.create(mapping);

    return mapping;
  }

  async update(
    mapping: DirectTaxAccountMapping,
  ): Promise<DirectTaxAccountMapping> {
    const updated: DirectTaxAccountMapping = {
      ...mapping,
      updatedAt: nowIso(),
    };

    await this.repository.update(updated);

    return updated;
  }

  async delete(
    id: string,
  ): Promise<void> {
    await this.repository.delete(id);
  }
}