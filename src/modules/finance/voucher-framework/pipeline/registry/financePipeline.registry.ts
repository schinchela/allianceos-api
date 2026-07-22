/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * File:
 * financePipeline.registry.ts
 *
 * Package:
 * FIN-VCH-001A
 */

import type {
  FinancePipelineExecutionContext,
  FinancePipelineName,
} from "../entities";

import type {
  FinancePipelineProvider,
} from "../providers";

export class FinancePipelineRegistry {
  private readonly providers =
    new Map<FinancePipelineName, FinancePipelineProvider>();

  register(
    provider: FinancePipelineProvider,
  ): void {
    this.providers.set(
      provider.pipelineName,
      provider,
    );
  }

  resolve(
    pipelineName: FinancePipelineName,
    context: FinancePipelineExecutionContext,
  ): FinancePipelineProvider | null {
    const provider =
      this.providers.get(pipelineName);

    if (!provider) {
      return null;
    }

    return provider.supports(context)
      ? provider
      : null;
  }

  list(): FinancePipelineProvider[] {
    return Array.from(this.providers.values());
  }

  clear(): void {
    this.providers.clear();
  }
}

export const financePipelineRegistry =
  new FinancePipelineRegistry();