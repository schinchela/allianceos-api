import type {
  StatementColumn,
  StatementRow,
  StatementAnalyticsResult,
} from "../types/statementEngine.types";

export class StatementEngine {
  static createResult<TData = unknown>(params: {
    columns: StatementColumn[];
    rows: StatementRow[];
    data: TData;
    metadata?: Record<string, unknown>;
  }): StatementAnalyticsResult<TData> {
    return {
      columns: params.columns,
      rows: params.rows,
      data: params.data,
      metadata: params.metadata,
    };
  }

  static totalRows(rows: StatementRow[], columnKey: string): number {
    let total = 0;

    for (const row of rows) {
      const value = Number(row.values[columnKey] || 0);

      if (Number.isFinite(value)) {
        total += value;
      }
    }

    return total;
  }
}