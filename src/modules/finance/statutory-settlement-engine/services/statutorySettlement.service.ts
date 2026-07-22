import type {
  StatutoryLiability,
} from "../entities";

import {
  bootstrapIndiaStatutorySettlementProviders,
  statutorySettlementProviderRegistry,
  type StatutorySettlementGenerationContext,
  type StatutorySettlementInstruction,
} from "../providers";

export interface GenerateStatutorySettlementInput {
  tenantId: string;

  financeTenantId: string;

  organizationId: string;

  financialYearId: string;

  liabilities: StatutoryLiability[];

  metadata?: Record<string, unknown>;
}

export class StatutorySettlementService {
  async generate(
    input: GenerateStatutorySettlementInput,
  ): Promise<StatutorySettlementInstruction> {
    bootstrapIndiaStatutorySettlementProviders();

    const context: StatutorySettlementGenerationContext = {
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      liabilities: input.liabilities,
      metadata: input.metadata,
    };

    const provider =
      statutorySettlementProviderRegistry.resolve(
        context,
      );

    return provider.generate(context);
  }
}