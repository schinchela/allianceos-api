import type {
  DirectTaxPostingInstruction,
} from "./postingInstruction.types";

export interface DirectTaxPostingResult {
  generated: boolean;

  applicable: boolean;

  instruction: DirectTaxPostingInstruction | null;

  reason: string;

  metadata?: Record<string, unknown>;
}