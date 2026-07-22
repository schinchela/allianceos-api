import type {
  TaxPipelineProvider,
} from "../providers";

export class TaxPipelineRegistry {
  private readonly providers: TaxPipelineProvider[] = [];

  register(
    provider: TaxPipelineProvider,
  ): void {
    this.providers.push(provider);
  }

  list(): TaxPipelineProvider[] {
    return [...this.providers];
  }

  ordered(): TaxPipelineProvider[] {
    return [...this.providers].sort((a, b) =>
      a.stageCode.localeCompare(b.stageCode),
    );
  }
}

export const taxPipelineRegistry =
  new TaxPipelineRegistry();