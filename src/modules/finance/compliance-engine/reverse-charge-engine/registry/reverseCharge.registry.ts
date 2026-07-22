import type {
  ReverseChargeInput,
} from "../entities";

import type {
  ReverseChargeProvider,
} from "../providers";

const providers: ReverseChargeProvider[] = [];

export function registerReverseChargeProvider(
  provider: ReverseChargeProvider,
): void {
  providers.push(provider);
}

export function getReverseChargeProvider(
  input: ReverseChargeInput,
): ReverseChargeProvider {

  const provider = providers
    .filter(
      (candidate) =>
        candidate.info.enabled &&
        candidate.supports(input),
    )
    .sort(
      (a, b) =>
        b.info.priority - a.info.priority,
    )[0];

  if (!provider) {
    throw new Error(
      "No Reverse Charge provider registered.",
    );
  }

  return provider;
}