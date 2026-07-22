import type {
  ReverseChargeInput,
  ReverseChargeResult,
} from "../entities";

import {
  getReverseChargeProvider,
} from "../registry";

export class ReverseChargeService {
  async determine(
    input: ReverseChargeInput,
  ): Promise<ReverseChargeResult> {
    const provider =
      getReverseChargeProvider(input);

    return provider.determine(input);
  }
}