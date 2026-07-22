import type {
  DirectTaxPostingResult,
} from "../entities";

import {
  DirectTaxPostingEngine,
  type GenerateDirectTaxPostingInstructionInput,
} from "../engine";

export class DirectTaxPostingService {
  private readonly engine =
    new DirectTaxPostingEngine();

  generate(
    input: GenerateDirectTaxPostingInstructionInput,
  ): DirectTaxPostingResult {
    return this.engine.generate(input);
  }
}