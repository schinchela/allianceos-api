import {
  formatNumberSeries,
  validateNumberSeries,
  type NumberSeries,
} from "./NumberSeries";

export interface GeneratedNumber {
  value: string;
  currentNumber: number;
  nextNumber: number;
  nextSeries: NumberSeries;
}

export class NumberGenerator {
  static next(
    series: NumberSeries,
  ): GeneratedNumber {
    validateNumberSeries(series);

    const value =
      formatNumberSeries(series);

    const nextNumber =
      series.currentNumber +
      series.incrementBy;

    if (
      !Number.isSafeInteger(nextNumber)
    ) {
      throw new RangeError(
        "The next Number Series value exceeds JavaScript's safe integer range.",
      );
    }

    return {
      value,

      currentNumber:
        series.currentNumber,

      nextNumber,

      nextSeries: {
        ...series,
        currentNumber: nextNumber,
      },
    };
  }

  static preview(
    series: NumberSeries,
  ): string {
    return formatNumberSeries(series);
  }
}