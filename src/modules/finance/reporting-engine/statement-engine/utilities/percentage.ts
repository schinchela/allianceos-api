import { FinancialMath } from "./financialMath";

export class Percentage {
  static of(part: number, whole: number, decimals = 2): number | null {
    const ratio = FinancialMath.safeDivide(part, whole, decimals + 2);

    if (ratio === null) {
      return null;
    }

    return FinancialMath.round(ratio * 100, decimals);
  }

  static change(
    current: number,
    previous: number,
    decimals = 2,
  ): number | null {
    if (previous === 0) {
      return null;
    }

    return this.of(current - previous, Math.abs(previous), decimals);
  }

  static format(value: number | null, decimals = 2): string {
    if (value === null || !Number.isFinite(value)) {
      return "N/A";
    }

    return `${FinancialMath.round(value, decimals).toFixed(decimals)}%`;
  }
}