import type { StatementRow } from "../types/statementEngine.types";

export type ComparableFlatRow = {
  key: string;
  label: string;
  groupKey?: string | null;
  groupLabel?: string | null;
  accountId?: string | null;
  accountCode?: string | null;
  accountName?: string | null;
  accountType?: string | null;
  amount: number;
};

export function buildComparableRows(params: {
  baseRows: ComparableFlatRow[];
  comparisonRows: ComparableFlatRow[];
}): StatementRow[] {
  const rowsByKey = new Map<
    string,
    {
      base?: ComparableFlatRow;
      comparison?: ComparableFlatRow;
    }
  >();

  for (const row of params.baseRows) {
    rowsByKey.set(row.key, {
      ...(rowsByKey.get(row.key) ?? {}),
      base: row,
    });
  }

  for (const row of params.comparisonRows) {
    rowsByKey.set(row.key, {
      ...(rowsByKey.get(row.key) ?? {}),
      comparison: row,
    });
  }

  return Array.from(rowsByKey.entries()).map(([key, rowPair]) => {
    const referenceRow = rowPair.base ?? rowPair.comparison;

    return {
      key,
      label: referenceRow?.label ?? key,
      groupKey: referenceRow?.groupKey ?? null,
      groupLabel: referenceRow?.groupLabel ?? null,
      accountId: referenceRow?.accountId ?? null,
      accountCode: referenceRow?.accountCode ?? null,
      accountName: referenceRow?.accountName ?? null,
      accountType: referenceRow?.accountType ?? null,
      values: {
        base: rowPair.base?.amount ?? 0,
        comparison: rowPair.comparison?.amount ?? 0,
      },
    };
  });
}