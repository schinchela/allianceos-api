import type {
  StatementColumn,
  StatementRow,
} from "../types/statementEngine.types";
import { VarianceCalculator } from "../calculators/variance.calculator";

export class ComparisonEngine {
  static compareRows(params: {
    baseColumnKey: string;
    comparisonColumnKey: string;
    rows: StatementRow[];
  }): StatementRow[] {
    return params.rows.map((row) => {
      const baseValue = Number(row.values[params.baseColumnKey] || 0);
      const comparisonValue = Number(
        row.values[params.comparisonColumnKey] || 0,
      );

      const variance = VarianceCalculator.calculate(
        baseValue,
        comparisonValue,
      );

      return {
        ...row,
        values: {
          ...row.values,
          variance: variance.variance,
          variancePercentage: variance.variancePercentage,
        },
      };
    });
  }

  static comparisonColumns(params: {
    baseLabel: string;
    comparisonLabel: string;
  }): StatementColumn[] {
    return [
      {
        key: "base",
        label: params.baseLabel,
        valueType: "AMOUNT",
      },
      {
        key: "comparison",
        label: params.comparisonLabel,
        valueType: "AMOUNT",
      },
      {
        key: "variance",
        label: "Variance",
        valueType: "AMOUNT",
      },
      {
        key: "variancePercentage",
        label: "Variance %",
        valueType: "PERCENTAGE",
      },
    ];
  }
}