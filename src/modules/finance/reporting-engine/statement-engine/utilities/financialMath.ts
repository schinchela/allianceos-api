export class FinancialMath {
  static round(value: number, decimals = 2): number {
    if (!Number.isFinite(value)) {
      return 0;
    }

    const factor = 10 ** decimals;
    return Math.round((value + Number.EPSILON) * factor) / factor;
  }

  static safeNumber(value: unknown): number {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      return 0;
    }

    return number;
  }

  static safeDivide(
    numerator: number,
    denominator: number,
    decimals = 2,
  ): number | null {
    if (!Number.isFinite(numerator) || !Number.isFinite(denominator)) {
      return null;
    }

    if (denominator === 0) {
      return null;
    }

    return this.round(numerator / denominator, decimals);
  }

  static sum(values: Array<number | null | undefined>): number {
  let total = 0;

  for (const value of values) {
    total += this.safeNumber(value);
  }

  return this.round(total);
}

  static absolute(value: number): number {
    return Math.abs(this.safeNumber(value));
  }
}