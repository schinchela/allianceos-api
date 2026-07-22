import type {
  CommonSizeValue,
  GrowthValue,
  RatioResult,
  TrendPoint,
  VarianceValue,
  StatementPeriod,
} from "../types/statementEngine.types";

import { CommonSizeCalculator } from "../calculators/commonSize.calculator";
import { GrowthCalculator } from "../calculators/growth.calculator";
import { RatioCalculator } from "../calculators/ratio.calculator";
import { TrendCalculator } from "../calculators/trend.calculator";
import { VarianceCalculator } from "../calculators/variance.calculator";

export class AnalyticsEngine {
  static variance(baseValue: number, comparisonValue: number): VarianceValue {
    return VarianceCalculator.calculate(baseValue, comparisonValue);
  }

  static growth(previousValue: number, currentValue: number): GrowthValue {
    return GrowthCalculator.calculate(previousValue, currentValue);
  }

  static commonSize(value: number, baseValue: number): CommonSizeValue {
    return CommonSizeCalculator.calculate(value, baseValue);
  }

  static ratio(params: {
    code: string;
    name: string;
    category: string;
    numerator: number;
    denominator: number;
  }): RatioResult {
    return RatioCalculator.calculate(
      params.code,
      params.name,
      params.category,
      params.numerator,
      params.denominator,
    );
  }

  static trend(
    periods: Array<{
      period: StatementPeriod;
      value: number;
    }>,
  ): TrendPoint[] {
    return TrendCalculator.calculate(periods);
  }
}