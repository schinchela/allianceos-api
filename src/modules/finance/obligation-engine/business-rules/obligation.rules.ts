import type {
  Obligation,
  ObligationStatus,
} from "../entities";

export class ObligationRules {
  static calculateOutstanding(
    originalAmount: number,
    settledAmount: number,
  ): number {
    return Math.max(
      0,
      Number(originalAmount || 0) - Number(settledAmount || 0),
    );
  }

  static determineStatus(
    originalAmount: number,
    settledAmount: number,
  ): ObligationStatus {
    if (settledAmount <= 0) {
      return "OPEN";
    }

    if (settledAmount >= originalAmount) {
      return "SETTLED";
    }

    return "PARTIALLY_SETTLED";
  }

  static applyAdjustment(
    obligation: Obligation,
    settledAmountDelta: number,
  ): Obligation {
    if (obligation.status === "CANCELLED") {
      throw new Error("Cancelled obligations cannot be adjusted.");
    }

    const settledAmount = Math.max(
      0,
      Number(obligation.settledAmount || 0) + Number(settledAmountDelta || 0),
    );

    if (settledAmount > obligation.originalAmount) {
      throw new Error("Settled amount cannot exceed original amount.");
    }

    const outstandingAmount = this.calculateOutstanding(
      obligation.originalAmount,
      settledAmount,
    );

    return {
      ...obligation,
      settledAmount,
      outstandingAmount,
      status: this.determineStatus(obligation.originalAmount, settledAmount),
      version: obligation.version + 1,
    };
  }

  static cancel(
    obligation: Obligation,
  ): Obligation {
    if (obligation.status === "CANCELLED") {
      throw new Error("Obligation is already cancelled.");
    }

    return {
      ...obligation,
      status: "CANCELLED",
      version: obligation.version + 1,
    };
  }

  static reopen(
    obligation: Obligation,
  ): Obligation {
    if (obligation.status !== "CANCELLED" && obligation.status !== "SETTLED") {
      throw new Error("Only cancelled or settled obligations can be reopened.");
    }

    return {
      ...obligation,
      status: this.determineStatus(
        obligation.originalAmount,
        obligation.settledAmount,
      ),
      outstandingAmount: this.calculateOutstanding(
        obligation.originalAmount,
        obligation.settledAmount,
      ),
      version: obligation.version + 1,
    };
  }
}