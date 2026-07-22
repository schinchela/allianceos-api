import type {
  CreateSettlementInput,
  CreateSettlementMatchInput,
} from "../entities";

export class SettlementRules {
  static calculateNetSettlement(input: {
    grossAmount: number;
    discountAmount?: number;
    writeOffAmount?: number;
    taxAdjustmentAmount?: number;
    exchangeDifferenceAmount?: number;
  }): number {
    return Number(
      (
        Number(input.grossAmount || 0) +
        Number(input.discountAmount || 0) +
        Number(input.writeOffAmount || 0) +
        Number(input.taxAdjustmentAmount || 0) +
        Number(input.exchangeDifferenceAmount || 0)
      ).toFixed(2),
    );
  }

  static calculateMatchNetAmount(match: CreateSettlementMatchInput): number {
    return Number(
      (
        Number(match.allocatedAmount || 0) +
        Number(match.discountAmount || 0) +
        Number(match.writeOffAmount || 0) +
        Number(match.taxAdjustmentAmount || 0) +
        Number(match.exchangeDifferenceAmount || 0)
      ).toFixed(2),
    );
  }

  static validateCreate(input: CreateSettlementInput): void {
    const netSettlementAmount = this.calculateNetSettlement(input);

    if (netSettlementAmount <= 0) {
      throw new Error("Net settlement amount must be greater than zero.");
    }

    const totalMatchNetAmount = input.matches.reduce(
      (sum, match) => sum + this.calculateMatchNetAmount(match),
      0,
    );

    if (totalMatchNetAmount <= 0) {
      throw new Error("Total matched amount must be greater than zero.");
    }

    if (totalMatchNetAmount > netSettlementAmount) {
      throw new Error("Matched amount cannot exceed settlement amount.");
    }
  }

  static validateMatch(match: CreateSettlementMatchInput): void {
    const netAmount = this.calculateMatchNetAmount(match);

    if (netAmount <= 0) {
      throw new Error("Settlement match net amount must be greater than zero.");
    }
  }

  static buildFifoMatches(params: {
    obligations: Array<{
      id: string;
      outstandingAmount: number;
    }>;
    amount: number;
  }): CreateSettlementMatchInput[] {
    let remaining = Number(params.amount || 0);

    if (!Number.isFinite(remaining) || remaining <= 0) {
      throw new Error("FIFO allocation amount must be greater than zero.");
    }

    const matches: CreateSettlementMatchInput[] = [];

    for (const obligation of params.obligations) {
      if (remaining <= 0) {
        break;
      }

      const outstanding = Number(obligation.outstandingAmount || 0);

      if (outstanding <= 0) {
        continue;
      }

      const allocatedAmount = Number(Math.min(remaining, outstanding).toFixed(2));

      matches.push({
        obligationId: obligation.id,
        allocatedAmount,
      });

      remaining = Number((remaining - allocatedAmount).toFixed(2));
    }

    if (matches.length === 0) {
      throw new Error("No outstanding obligations available for FIFO settlement.");
    }

    return matches;
  }
}