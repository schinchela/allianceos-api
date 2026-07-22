export class Money {
  static readonly SCALE = 2;

  static zero(): number {
    return 0;
  }

  static round(value: number, scale = Money.SCALE): number {
    const factor = Math.pow(10, scale);
    return Math.round(value * factor) / factor;
  }

  static add(...values: number[]): number {
    return this.round(values.reduce((a, b) => a + b, 0));
  }

  static subtract(left: number, right: number): number {
    return this.round(left - right);
  }

  static multiply(left: number, right: number): number {
    return this.round(left * right);
  }

  static divide(left: number, right: number): number {
    if (right === 0) {
      throw new Error("Division by zero.");
    }

    return this.round(left / right);
  }

  static compare(left: number, right: number): number {
    const l = this.round(left);
    const r = this.round(right);

    if (l === r) {
      return 0;
    }

    return l > r ? 1 : -1;
  }

  static isZero(value: number): boolean {
    return this.round(value) === 0;
  }

  static absolute(value: number): number {
    return this.round(Math.abs(value));
  }

  static negate(value: number): number {
    return this.round(-value);
  }
}