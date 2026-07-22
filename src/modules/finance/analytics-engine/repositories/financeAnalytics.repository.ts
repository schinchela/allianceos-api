import type {
  FinanceAnalyticsInsight,
  FinanceInsightEvidence,
  FinanceInsightSeverity,
  FinanceInsightStatus,
  FinancePerformanceAnalytics,
  FinanceCashflowAnalytics,
  FinanceWorkingCapitalAnalytics,
  FinanceProfitabilityAnalytics,
  FinanceControlAnalytics,
  FinanceControlAnomaly,
  FinanceControlRiskLevel,
} from "../entities";

type Row = Record<string, unknown>;

interface InsightDraft {
  insightCode: string;
  category: string;
  title: string;
  summary: string;
  explanation: string;
  severity: FinanceInsightSeverity;
  confidence: number;
  metricValue: number | null;
  comparisonValue: number | null;
  varianceValue: number | null;
  variancePercent: number | null;
  currencyCode: string | null;
  evidence: FinanceInsightEvidence[];
}

export class FinanceAnalyticsRepository {
  constructor(
    private readonly db: D1Database,
  ) {}

  async generate(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string | null;
  }) {
    const now = new Date().toISOString();
    const currentFrom = new Date(
      Date.now() - 30 * 86_400_000,
    ).toISOString().slice(0, 10);
    const previousFrom = new Date(
      Date.now() - 60 * 86_400_000,
    ).toISOString().slice(0, 10);

    const ledger = await this.db
      .prepare(
        `
        SELECT
          COALESCE(SUM(
            CASE WHEN transaction_date >= ?
            THEN debit + credit ELSE 0 END
          ), 0) AS current_value,
          COALESCE(SUM(
            CASE
              WHEN transaction_date >= ?
               AND transaction_date < ?
              THEN debit + credit ELSE 0
            END
          ), 0) AS previous_value,
          COUNT(
            CASE WHEN transaction_date >= ?
            THEN 1 END
          ) AS current_count
        FROM finance_ledger_entries
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND deleted_at IS NULL
        `,
      )
      .bind(
        currentFrom,
        previousFrom,
        currentFrom,
        currentFrom,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .first<Row>();

    const sales = await this.db
      .prepare(
        `
        SELECT
          COALESCE(SUM(
            CASE WHEN invoice_date >= ?
            THEN total_amount ELSE 0 END
          ), 0) AS current_value,
          COALESCE(SUM(
            CASE
              WHEN invoice_date >= ?
               AND invoice_date < ?
              THEN total_amount ELSE 0
            END
          ), 0) AS previous_value,
          COUNT(
            CASE WHEN invoice_date >= ?
            THEN 1 END
          ) AS current_count
        FROM finance_sales_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
        `,
      )
      .bind(
        currentFrom,
        previousFrom,
        currentFrom,
        currentFrom,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .first<Row>();

    const purchases = await this.db
      .prepare(
        `
        SELECT
          COALESCE(SUM(
            CASE WHEN invoice_date >= ?
            THEN total_amount ELSE 0 END
          ), 0) AS current_value,
          COALESCE(SUM(
            CASE
              WHEN invoice_date >= ?
               AND invoice_date < ?
              THEN total_amount ELSE 0
            END
          ), 0) AS previous_value,
          COUNT(
            CASE WHEN invoice_date >= ?
            THEN 1 END
          ) AS current_count
        FROM finance_purchase_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
        `,
      )
      .bind(
        currentFrom,
        previousFrom,
        currentFrom,
        currentFrom,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .first<Row>();

    const drafts = [
      this.buildTrendInsight({
        code: "LEDGER_ACTIVITY_30D",
        category: "ACTIVITY",
        title: "Ledger activity movement",
        label: "ledger activity",
        current: Number(ledger?.current_value || 0),
        previous: Number(ledger?.previous_value || 0),
        count: Number(ledger?.current_count || 0),
        source: "LEDGER",
        route: "/finance-v2/ledger",
        measure: "Total debit plus credit over the latest 30 days",
      }),
      this.buildTrendInsight({
        code: "SALES_TREND_30D",
        category: "REVENUE",
        title: "Posted sales movement",
        label: "posted sales",
        current: Number(sales?.current_value || 0),
        previous: Number(sales?.previous_value || 0),
        count: Number(sales?.current_count || 0),
        source: "SALES_INVOICE",
        route: "/finance-v2/transactions/sales-invoices",
        measure: "Posted sales invoice value over the latest 30 days",
      }),
      this.buildTrendInsight({
        code: "PURCHASE_TREND_30D",
        category: "COST",
        title: "Posted purchase movement",
        label: "posted purchases",
        current: Number(purchases?.current_value || 0),
        previous: Number(purchases?.previous_value || 0),
        count: Number(purchases?.current_count || 0),
        source: "PURCHASE_INVOICE",
        route: "/finance-v2/transactions/purchase-invoices",
        measure: "Posted purchase invoice value over the latest 30 days",
      }),
    ];

    for (const draft of drafts) {
      await this.upsert({
        ...params,
        draft,
        now,
      });
    }

    return this.list(params);
  }

  async performance(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }): Promise<FinancePerformanceAnalytics> {
    const months = Math.min(
      Math.max(
        Number(params.months || 12),
        3,
      ),
      24,
    );

    const currentMonth =
      new Date()
        .toISOString()
        .slice(0, 7);

    const monthKeys: string[] = [];

    for (
      let offset = months - 1;
      offset >= 0;
      offset -= 1
    ) {
      const date = new Date();
      date.setUTCDate(1);
      date.setUTCMonth(
        date.getUTCMonth() - offset,
      );

      monthKeys.push(
        date
          .toISOString()
          .slice(0, 7),
      );
    }

    const periodFrom =
      `${monthKeys[0]}-01`;

    const periodToDate =
      new Date();
    periodToDate.setUTCMonth(
      periodToDate.getUTCMonth() + 1,
      0,
    );

    const periodTo =
      periodToDate
        .toISOString()
        .slice(0, 10);

    const salesRows = await this.db
      .prepare(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_sales_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        periodFrom,
        periodTo,
      )
      .all<Row>();

    const purchaseRows = await this.db
      .prepare(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_purchase_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        periodFrom,
        periodTo,
      )
      .all<Row>();

    const paymentRows = await this.db
      .prepare(
        `
        SELECT
          substr(voucher_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_payment_vouchers
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND voucher_date >= ?
          AND voucher_date <= ?
        GROUP BY substr(voucher_date, 1, 7)
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        periodFrom,
        periodTo,
      )
      .all<Row>();

    const toMap = (
      rows: Row[],
    ): Map<string, number> =>
      new Map(
        rows.map((row) => [
          String(row.month_key),
          Number(row.amount || 0),
        ]),
      );

    const salesMap =
      toMap(salesRows.results || []);
    const purchaseMap =
      toMap(purchaseRows.results || []);
    const paymentMap =
      toMap(paymentRows.results || []);

    const monthFormatter =
      new Intl.DateTimeFormat(
        "en-IN",
        {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        },
      );

    const series =
      monthKeys.map((month) => {
        const sales =
          salesMap.get(month) || 0;
        const purchases =
          purchaseMap.get(month) || 0;
        const payments =
          paymentMap.get(month) || 0;
        const contribution =
          sales - purchases;

        return {
          month,
          monthLabel:
            monthFormatter.format(
              new Date(
                `${month}-01T00:00:00.000Z`,
              ),
            ),
          sales,
          purchases,
          payments,
          contribution,
          revenuePurchaseRatio:
            purchases === 0
              ? sales === 0
                ? null
                : 100
              : sales / purchases,
        };
      });

    const totals = series.reduce(
      (result, point) => ({
        sales:
          result.sales + point.sales,
        purchases:
          result.purchases +
          point.purchases,
        payments:
          result.payments +
          point.payments,
        contribution:
          result.contribution +
          point.contribution,
      }),
      {
        sales: 0,
        purchases: 0,
        payments: 0,
        contribution: 0,
      },
    );

    const half =
      Math.max(
        1,
        Math.floor(series.length / 2),
      );

    const previous =
      series.slice(0, half);

    const current =
      series.slice(half);

    const sum = (
      rows: typeof series,
      key:
        | "sales"
        | "purchases"
        | "payments"
        | "contribution",
    ) =>
      rows.reduce(
        (total, row) =>
          total + row[key],
        0,
      );

    const growthPercent = (
      currentValue: number,
      previousValue: number,
    ): number | null => {
      if (previousValue === 0) {
        return currentValue === 0
          ? 0
          : null;
      }

      return (
        ((currentValue - previousValue) /
          Math.abs(previousValue)) *
        100
      );
    };

    const sortedByContribution =
      [...series].sort(
        (left, right) =>
          right.contribution -
          left.contribution,
      );

    const best =
      sortedByContribution[0];
    const weakest =
      sortedByContribution[
        sortedByContribution.length - 1
      ];

    return {
      months,
      periodFrom,
      periodTo,
      currencyCode: "INR",
      totals: {
        ...totals,
        revenuePurchaseRatio:
          totals.purchases === 0
            ? totals.sales === 0
              ? null
              : 100
            : totals.sales /
              totals.purchases,
      },
      growth: {
        salesPercent:
          growthPercent(
            sum(current, "sales"),
            sum(previous, "sales"),
          ),
        purchasesPercent:
          growthPercent(
            sum(current, "purchases"),
            sum(previous, "purchases"),
          ),
        paymentsPercent:
          growthPercent(
            sum(current, "payments"),
            sum(previous, "payments"),
          ),
        contributionPercent:
          growthPercent(
            sum(
              current,
              "contribution",
            ),
            sum(
              previous,
              "contribution",
            ),
          ),
      },
      bestMonth: {
        month:
          best?.month || null,
        monthLabel:
          best?.monthLabel || null,
        contribution:
          best?.contribution || 0,
      },
      weakestMonth: {
        month:
          weakest?.month || null,
        monthLabel:
          weakest?.monthLabel || null,
        contribution:
          weakest?.contribution || 0,
      },
      series,
    };
  }

  async cashflow(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }): Promise<FinanceCashflowAnalytics> {
    const months = Math.min(
      Math.max(
        Number(params.months || 12),
        3,
      ),
      24,
    );

    const monthKeys: string[] = [];

    for (
      let offset = months - 1;
      offset >= 0;
      offset -= 1
    ) {
      const date = new Date();
      date.setUTCDate(1);
      date.setUTCMonth(
        date.getUTCMonth() - offset,
      );

      monthKeys.push(
        date.toISOString().slice(0, 7),
      );
    }

    const periodFrom =
      `${monthKeys[0]}-01`;

    const periodToDate = new Date();
    periodToDate.setUTCMonth(
      periodToDate.getUTCMonth() + 1,
      0,
    );

    const periodTo =
      periodToDate
        .toISOString()
        .slice(0, 10);

    const querySeries = async (
      sql: string,
    ) =>
      (
        await this.db
          .prepare(sql)
          .bind(
            params.tenantId,
            params.financeTenantId,
            params.organizationId,
            params.financialYearId,
            periodFrom,
            periodTo,
          )
          .all<Row>()
      ).results || [];

    const receiptRows =
      await querySeries(
        `
        SELECT
          substr(voucher_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_receipt_vouchers
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND voucher_date >= ?
          AND voucher_date <= ?
        GROUP BY substr(voucher_date, 1, 7)
        `,
      );

    const paymentRows =
      await querySeries(
        `
        SELECT
          substr(voucher_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_payment_vouchers
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND voucher_date >= ?
          AND voucher_date <= ?
        GROUP BY substr(voucher_date, 1, 7)
        `,
      );

    const salesRows =
      await querySeries(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_sales_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      );

    const purchaseRows =
      await querySeries(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_purchase_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      );

    const toMap = (
      rows: Row[],
    ) =>
      new Map(
        rows.map((row) => [
          String(row.month_key),
          Number(row.amount || 0),
        ]),
      );

    const receipts =
      toMap(receiptRows);
    const payments =
      toMap(paymentRows);
    const sales =
      toMap(salesRows);
    const purchases =
      toMap(purchaseRows);

    const formatter =
      new Intl.DateTimeFormat(
        "en-IN",
        {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        },
      );

    let cumulativeCashMovement = 0;

    const series =
      monthKeys.map((month) => {
        const receiptAmount =
          receipts.get(month) || 0;
        const paymentAmount =
          payments.get(month) || 0;
        const postedSales =
          sales.get(month) || 0;
        const postedPurchases =
          purchases.get(month) || 0;
        const netCashMovement =
          receiptAmount -
          paymentAmount;

        cumulativeCashMovement +=
          netCashMovement;

        return {
          month,
          monthLabel:
            formatter.format(
              new Date(
                `${month}-01T00:00:00.000Z`,
              ),
            ),
          receipts: receiptAmount,
          payments: paymentAmount,
          netCashMovement,
          cumulativeCashMovement,
          postedSales,
          postedPurchases,
          receiptRealizationRatio:
            postedSales === 0
              ? receiptAmount === 0
                ? null
                : 100
              : receiptAmount /
                postedSales,
          paymentSettlementRatio:
            postedPurchases === 0
              ? paymentAmount === 0
                ? null
                : 100
              : paymentAmount /
                postedPurchases,
        };
      });

    const totals = series.reduce(
      (result, point) => ({
        receipts:
          result.receipts +
          point.receipts,
        payments:
          result.payments +
          point.payments,
        netCashMovement:
          result.netCashMovement +
          point.netCashMovement,
        postedSales:
          result.postedSales +
          point.postedSales,
        postedPurchases:
          result.postedPurchases +
          point.postedPurchases,
      }),
      {
        receipts: 0,
        payments: 0,
        netCashMovement: 0,
        postedSales: 0,
        postedPurchases: 0,
      },
    );

    const sorted =
      [...series].sort(
        (left, right) =>
          right.netCashMovement -
          left.netCashMovement,
      );

    const best = sorted[0];
    const weakest =
      sorted[sorted.length - 1];

    return {
      months,
      periodFrom,
      periodTo,
      currencyCode: "INR",
      totals: {
        ...totals,
        receiptRealizationRatio:
          totals.postedSales === 0
            ? totals.receipts === 0
              ? null
              : 100
            : totals.receipts /
              totals.postedSales,
        paymentSettlementRatio:
          totals.postedPurchases === 0
            ? totals.payments === 0
              ? null
              : 100
            : totals.payments /
              totals.postedPurchases,
      },
      positiveMonthCount:
        series.filter(
          (point) =>
            point.netCashMovement >= 0,
        ).length,
      negativeMonthCount:
        series.filter(
          (point) =>
            point.netCashMovement < 0,
        ).length,
      bestMonth: {
        month: best?.month || null,
        monthLabel:
          best?.monthLabel || null,
        netCashMovement:
          best?.netCashMovement || 0,
      },
      weakestMonth: {
        month:
          weakest?.month || null,
        monthLabel:
          weakest?.monthLabel || null,
        netCashMovement:
          weakest?.netCashMovement || 0,
      },
      series,
    };
  }

  async workingCapital(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }): Promise<FinanceWorkingCapitalAnalytics> {
    const months = Math.min(
      Math.max(
        Number(params.months || 12),
        3,
      ),
      24,
    );

    const monthKeys: string[] = [];

    for (
      let offset = months - 1;
      offset >= 0;
      offset -= 1
    ) {
      const date = new Date();
      date.setUTCDate(1);
      date.setUTCMonth(
        date.getUTCMonth() - offset,
      );

      monthKeys.push(
        date.toISOString().slice(0, 7),
      );
    }

    const periodFrom =
      `${monthKeys[0]}-01`;

    const periodToDate = new Date();
    periodToDate.setUTCMonth(
      periodToDate.getUTCMonth() + 1,
      0,
    );

    const periodTo =
      periodToDate
        .toISOString()
        .slice(0, 10);

    const customerRows = await this.db
      .prepare(
        `
        SELECT
          s.customer_id AS party_id,
          p.party_code,
          COALESCE(
            p.display_name,
            s.customer_id
          ) AS display_name,
          COALESCE(
            SUM(s.total_amount),
            0
          ) AS amount,
          COUNT(*) AS transaction_count
        FROM finance_sales_invoices s
        LEFT JOIN parties p
          ON p.id = s.customer_id
         AND p.tenant_id = s.tenant_id
        WHERE s.tenant_id = ?
          AND s.finance_tenant_id = ?
          AND s.organization_id = ?
          AND s.financial_year_id = ?
          AND s.status = 'POSTED'
          AND s.invoice_date >= ?
          AND s.invoice_date <= ?
        GROUP BY
          s.customer_id,
          p.party_code,
          p.display_name
        ORDER BY amount DESC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        periodFrom,
        periodTo,
      )
      .all<Row>();

    const vendorRows = await this.db
      .prepare(
        `
        SELECT
          pch.vendor_id AS party_id,
          p.party_code,
          COALESCE(
            p.display_name,
            pch.vendor_id
          ) AS display_name,
          COALESCE(
            SUM(pch.total_amount),
            0
          ) AS amount,
          COUNT(*) AS transaction_count
        FROM finance_purchase_invoices pch
        LEFT JOIN parties p
          ON p.id = pch.vendor_id
         AND p.tenant_id = pch.tenant_id
        WHERE pch.tenant_id = ?
          AND pch.finance_tenant_id = ?
          AND pch.organization_id = ?
          AND pch.financial_year_id = ?
          AND pch.status = 'POSTED'
          AND pch.invoice_date >= ?
          AND pch.invoice_date <= ?
        GROUP BY
          pch.vendor_id,
          p.party_code,
          p.display_name
        ORDER BY amount DESC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        periodFrom,
        periodTo,
      )
      .all<Row>();

    const queryMonthly = async (
      sql: string,
    ) =>
      (
        await this.db
          .prepare(sql)
          .bind(
            params.tenantId,
            params.financeTenantId,
            params.organizationId,
            params.financialYearId,
            periodFrom,
            periodTo,
          )
          .all<Row>()
      ).results || [];

    const salesRows =
      await queryMonthly(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_sales_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      );

    const purchaseRows =
      await queryMonthly(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_purchase_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      );

    const receiptRows =
      await queryMonthly(
        `
        SELECT
          substr(voucher_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_receipt_vouchers
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND voucher_date >= ?
          AND voucher_date <= ?
        GROUP BY substr(voucher_date, 1, 7)
        `,
      );

    const paymentRows =
      await queryMonthly(
        `
        SELECT
          substr(voucher_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_payment_vouchers
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND voucher_date >= ?
          AND voucher_date <= ?
        GROUP BY substr(voucher_date, 1, 7)
        `,
      );

    const toMap = (
      rows: Row[],
    ) =>
      new Map(
        rows.map((row) => [
          String(row.month_key),
          Number(row.amount || 0),
        ]),
      );

    const salesMap = toMap(salesRows);
    const purchaseMap =
      toMap(purchaseRows);
    const receiptMap =
      toMap(receiptRows);
    const paymentMap =
      toMap(paymentRows);

    const formatter =
      new Intl.DateTimeFormat(
        "en-IN",
        {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        },
      );

    const monthlyConversion =
      monthKeys.map((month) => {
        const sales =
          salesMap.get(month) || 0;
        const purchases =
          purchaseMap.get(month) || 0;
        const receipts =
          receiptMap.get(month) || 0;
        const payments =
          paymentMap.get(month) || 0;

        return {
          month,
          monthLabel:
            formatter.format(
              new Date(
                `${month}-01T00:00:00.000Z`,
              ),
            ),
          sales,
          receipts,
          purchases,
          payments,
          receiptConversionRatio:
            sales === 0
              ? receipts === 0
                ? null
                : 100
              : receipts / sales,
          paymentConversionRatio:
            purchases === 0
              ? payments === 0
                ? null
                : 100
              : payments / purchases,
        };
      });

    const totals =
      monthlyConversion.reduce(
        (result, point) => ({
          sales:
            result.sales + point.sales,
          purchases:
            result.purchases +
            point.purchases,
          receipts:
            result.receipts +
            point.receipts,
          payments:
            result.payments +
            point.payments,
        }),
        {
          sales: 0,
          purchases: 0,
          receipts: 0,
          payments: 0,
        },
      );

    const buildConcentration = (
      rows: Row[],
    ) => {
      const total = rows.reduce(
        (sum, row) =>
          sum +
          Number(row.amount || 0),
        0,
      );

      const parties = rows.map(
        (row) => {
          const amount =
            Number(row.amount || 0);

          return {
            partyId:
              String(row.party_id),
            partyCode:
              row.party_code
                ? String(row.party_code)
                : null,
            displayName:
              String(row.display_name),
            amount,
            transactionCount:
              Number(
                row.transaction_count ||
                  0,
              ),
            sharePercent:
              total === 0
                ? 0
                : (amount / total) *
                  100,
          };
        },
      );

      const topPartySharePercent =
        parties[0]?.sharePercent || 0;

      const topFiveSharePercent =
        parties
          .slice(0, 5)
          .reduce(
            (sum, party) =>
              sum +
              party.sharePercent,
            0,
          );

      const riskLevel:
        | "LOW"
        | "MEDIUM"
        | "HIGH" =
        topPartySharePercent >= 50 ||
        topFiveSharePercent >= 85
          ? "HIGH"
          : topPartySharePercent >= 30 ||
              topFiveSharePercent >= 65
            ? "MEDIUM"
            : "LOW";

      return {
        topPartySharePercent,
        topFiveSharePercent,
        uniquePartyCount:
          parties.length,
        riskLevel,
        parties,
      };
    };

    return {
      months,
      periodFrom,
      periodTo,
      currencyCode: "INR",
      totals: {
        ...totals,
        salesReceiptGap:
          totals.sales -
          totals.receipts,
        purchasePaymentGap:
          totals.purchases -
          totals.payments,
        receiptConversionRatio:
          totals.sales === 0
            ? totals.receipts === 0
              ? null
              : 100
            : totals.receipts /
              totals.sales,
        paymentConversionRatio:
          totals.purchases === 0
            ? totals.payments === 0
              ? null
              : 100
            : totals.payments /
              totals.purchases,
      },
      customerConcentration:
        buildConcentration(
          customerRows.results || [],
        ),
      vendorConcentration:
        buildConcentration(
          vendorRows.results || [],
        ),
      monthlyConversion,
    };
  }

  async profitability(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    months?: number;
  }): Promise<FinanceProfitabilityAnalytics> {
    const months = Math.min(
      Math.max(
        Number(params.months || 12),
        3,
      ),
      24,
    );

    const monthKeys: string[] = [];

    for (
      let offset = months - 1;
      offset >= 0;
      offset -= 1
    ) {
      const date = new Date();
      date.setUTCDate(1);
      date.setUTCMonth(
        date.getUTCMonth() - offset,
      );

      monthKeys.push(
        date.toISOString().slice(0, 7),
      );
    }

    const periodFrom =
      `${monthKeys[0]}-01`;

    const periodToDate =
      new Date();

    periodToDate.setUTCMonth(
      periodToDate.getUTCMonth() + 1,
      0,
    );

    const periodTo =
      periodToDate
        .toISOString()
        .slice(0, 10);

    const queryMonthly = async (
      sql: string,
    ) =>
      (
        await this.db
          .prepare(sql)
          .bind(
            params.tenantId,
            params.financeTenantId,
            params.organizationId,
            params.financialYearId,
            periodFrom,
            periodTo,
          )
          .all<Row>()
      ).results || [];

    const revenueRows =
      await queryMonthly(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_sales_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      );

    const purchaseRows =
      await queryMonthly(
        `
        SELECT
          substr(invoice_date, 1, 7) AS month_key,
          COALESCE(SUM(total_amount), 0) AS amount
        FROM finance_purchase_invoices
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND status = 'POSTED'
          AND invoice_date >= ?
          AND invoice_date <= ?
        GROUP BY substr(invoice_date, 1, 7)
        `,
      );

    const toMap = (
      rows: Row[],
    ) =>
      new Map(
        rows.map((row) => [
          String(row.month_key),
          Number(row.amount || 0),
        ]),
      );

    const revenueMap =
      toMap(revenueRows);

    const purchaseMap =
      toMap(purchaseRows);

    const formatter =
      new Intl.DateTimeFormat(
        "en-IN",
        {
          month: "short",
          year: "2-digit",
          timeZone: "UTC",
        },
      );

    const rawSeries =
      monthKeys.map((month) => {
        const revenue =
          revenueMap.get(month) || 0;

        const purchaseCost =
          purchaseMap.get(month) || 0;

        const contribution =
          revenue - purchaseCost;

        return {
          month,
          monthLabel:
            formatter.format(
              new Date(
                `${month}-01T00:00:00.000Z`,
              ),
            ),
          revenue,
          purchaseCost,
          contribution,
          marginPercent:
            revenue === 0
              ? contribution === 0
                ? null
                : contribution > 0
                  ? 100
                  : -100
              : (contribution /
                  revenue) *
                100,
        };
      });

    const growthPercent = (
      current: number,
      previous: number,
    ): number | null => {
      if (previous === 0) {
        return current === 0
          ? 0
          : null;
      }

      return (
        ((current - previous) /
          Math.abs(previous)) *
        100
      );
    };

    const series =
      rawSeries.map(
        (point, index) => {
          const previous =
            rawSeries[index - 1];

          return {
            ...point,
            revenueGrowthPercent:
              previous
                ? growthPercent(
                    point.revenue,
                    previous.revenue,
                  )
                : null,
            contributionGrowthPercent:
              previous
                ? growthPercent(
                    point.contribution,
                    previous.contribution,
                  )
                : null,
          };
        },
      );

    const totals =
      series.reduce(
        (result, point) => ({
          revenue:
            result.revenue +
            point.revenue,
          purchaseCost:
            result.purchaseCost +
            point.purchaseCost,
          contribution:
            result.contribution +
            point.contribution,
        }),
        {
          revenue: 0,
          purchaseCost: 0,
          contribution: 0,
        },
      );

    const validMargins =
      series
        .map(
          (point) =>
            point.marginPercent,
        )
        .filter(
          (
            value,
          ): value is number =>
            value !== null,
        );

    const sorted =
      [...series].sort(
        (left, right) =>
          right.contribution -
          left.contribution,
      );

    const best =
      sorted[0];

    const weakest =
      sorted[
        sorted.length - 1
      ];

    return {
      months,
      periodFrom,
      periodTo,
      currencyCode: "INR",
      totals: {
        ...totals,
        marginPercent:
          totals.revenue === 0
            ? totals.contribution === 0
              ? null
              : totals.contribution > 0
                ? 100
                : -100
            : (totals.contribution /
                totals.revenue) *
              100,
      },
      profitableMonthCount:
        series.filter(
          (point) =>
            point.contribution >= 0,
        ).length,
      lossMonthCount:
        series.filter(
          (point) =>
            point.contribution < 0,
        ).length,
      averageMonthlyMarginPercent:
        validMargins.length
          ? validMargins.reduce(
              (sum, value) =>
                sum + value,
              0,
            ) / validMargins.length
          : null,
      bestMonth: {
        month:
          best?.month || null,
        monthLabel:
          best?.monthLabel || null,
        contribution:
          best?.contribution || 0,
        marginPercent:
          best?.marginPercent ?? null,
      },
      weakestMonth: {
        month:
          weakest?.month || null,
        monthLabel:
          weakest?.monthLabel || null,
        contribution:
          weakest?.contribution || 0,
        marginPercent:
          weakest?.marginPercent ??
          null,
      },
      series,
    };
  }

  async controls(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }): Promise<FinanceControlAnalytics> {
    const periodTo =
      new Date()
        .toISOString()
        .slice(0, 10);

    const periodFromDate =
      new Date();

    periodFromDate.setUTCDate(
      periodFromDate.getUTCDate() - 90,
    );

    const periodFrom =
      periodFromDate
        .toISOString()
        .slice(0, 10);

    const ledgerStats =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS line_count,
            COALESCE(
              AVG(ABS(debit) + ABS(credit)),
              0
            ) AS average_amount,
            COALESCE(
              MAX(ABS(debit) + ABS(credit)),
              0
            ) AS maximum_amount,
            SUM(
              CASE
                WHEN ABS(debit) + ABS(credit) = 0
                THEN 1
                ELSE 0
              END
            ) AS zero_value_count,
            SUM(
              CASE
                WHEN strftime('%w', transaction_date)
                  IN ('0', '6')
                THEN 1
                ELSE 0
              END
            ) AS weekend_count
          FROM finance_ledger_entries
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND transaction_date >= ?
            AND transaction_date <= ?
            AND deleted_at IS NULL
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
        )
        .first<Row>();

    const averageLedgerAmount =
      Number(
        ledgerStats?.average_amount || 0,
      );

    const highValueThreshold =
      Math.max(
        averageLedgerAmount * 3,
        1,
      );

    const highValueRow =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS occurrence_count,
            COALESCE(
              SUM(ABS(debit) + ABS(credit)),
              0
            ) AS total_amount
          FROM finance_ledger_entries
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND transaction_date >= ?
            AND transaction_date <= ?
            AND deleted_at IS NULL
            AND ABS(debit) + ABS(credit) >= ?
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
          highValueThreshold,
        )
        .first<Row>();

    const duplicateRow =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS duplicate_group_count,
            COALESCE(
              SUM(group_count),
              0
            ) AS duplicate_line_count
          FROM (
            SELECT
              transaction_date,
              account_id,
              debit,
              credit,
              COUNT(*) AS group_count
            FROM finance_ledger_entries
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND financial_year_id = ?
              AND transaction_date >= ?
              AND transaction_date <= ?
              AND deleted_at IS NULL
            GROUP BY
              transaction_date,
              account_id,
              debit,
              credit
            HAVING COUNT(*) > 1
          )
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
        )
        .first<Row>();

    const concentrationRow =
      await this.db
        .prepare(
          `
          WITH account_totals AS (
            SELECT
              account_id,
              SUM(
                ABS(debit) + ABS(credit)
              ) AS amount
            FROM finance_ledger_entries
            WHERE tenant_id = ?
              AND finance_tenant_id = ?
              AND organization_id = ?
              AND financial_year_id = ?
              AND transaction_date >= ?
              AND transaction_date <= ?
              AND deleted_at IS NULL
            GROUP BY account_id
          ),
          total_value AS (
            SELECT
              COALESCE(SUM(amount), 0)
                AS grand_total
            FROM account_totals
          )
          SELECT
            COALESCE(
              MAX(account_totals.amount),
              0
            ) AS top_amount,
            COALESCE(
              total_value.grand_total,
              0
            ) AS grand_total
          FROM account_totals
          CROSS JOIN total_value
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
        )
        .first<Row>();

    const salesStats =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS transaction_count,
            COALESCE(
              AVG(total_amount),
              0
            ) AS average_amount
          FROM finance_sales_invoices
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND status = 'POSTED'
            AND invoice_date >= ?
            AND invoice_date <= ?
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
        )
        .first<Row>();

    const purchaseStats =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS transaction_count,
            COALESCE(
              AVG(total_amount),
              0
            ) AS average_amount
          FROM finance_purchase_invoices
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND status = 'POSTED'
            AND invoice_date >= ?
            AND invoice_date <= ?
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
        )
        .first<Row>();

    const salesAverage =
      Number(
        salesStats?.average_amount || 0,
      );

    const purchaseAverage =
      Number(
        purchaseStats?.average_amount || 0,
      );

    const salesSpikeRow =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS occurrence_count,
            COALESCE(
              SUM(total_amount),
              0
            ) AS total_amount
          FROM finance_sales_invoices
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND status = 'POSTED'
            AND invoice_date >= ?
            AND invoice_date <= ?
            AND total_amount >= ?
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
          Math.max(
            salesAverage * 3,
            1,
          ),
        )
        .first<Row>();

    const purchaseSpikeRow =
      await this.db
        .prepare(
          `
          SELECT
            COUNT(*) AS occurrence_count,
            COALESCE(
              SUM(total_amount),
              0
            ) AS total_amount
          FROM finance_purchase_invoices
          WHERE tenant_id = ?
            AND finance_tenant_id = ?
            AND organization_id = ?
            AND financial_year_id = ?
            AND status = 'POSTED'
            AND invoice_date >= ?
            AND invoice_date <= ?
            AND total_amount >= ?
          `,
        )
        .bind(
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          periodFrom,
          periodTo,
          Math.max(
            purchaseAverage * 3,
            1,
          ),
        )
        .first<Row>();

    const topAmount =
      Number(
        concentrationRow?.top_amount || 0,
      );

    const grandTotal =
      Number(
        concentrationRow?.grand_total || 0,
      );

    const topAccountSharePercent =
      grandTotal === 0
        ? 0
        : (topAmount / grandTotal) *
          100;

    const anomalies:
      FinanceControlAnomaly[] = [];

    const riskLevel = (
      score: number,
    ): FinanceControlRiskLevel => {
      if (score >= 85) {
        return "CRITICAL";
      }

      if (score >= 65) {
        return "HIGH";
      }

      if (score >= 35) {
        return "MEDIUM";
      }

      return "LOW";
    };

    const addAnomaly = (
      anomaly: Omit<
        FinanceControlAnomaly,
        "riskLevel"
      >,
    ) => {
      anomalies.push({
        ...anomaly,
        riskLevel:
          riskLevel(
            anomaly.riskScore,
          ),
      });
    };

    const highValueCount =
      Number(
        highValueRow?.occurrence_count ||
          0,
      );

    if (highValueCount > 0) {
      addAnomaly({
        id: "control_high_value_ledger",
        anomalyType:
          "HIGH_VALUE_LEDGER",
        title:
          "Unusual high-value ledger activity",
        summary:
          `${highValueCount} ledger lines exceeded three times the 90-day average value.`,
        riskScore:
          Math.min(
            100,
            35 + highValueCount * 8,
          ),
        amount:
          Number(
            highValueRow?.total_amount ||
              0,
          ),
        occurrenceCount:
          highValueCount,
        evidenceRoute:
          "/finance-v2/ledger",
        evidenceFilters: {
          periodFrom,
          periodTo,
          minimumAmount:
            String(
              highValueThreshold,
            ),
        },
      });
    }

    const duplicateCount =
      Number(
        duplicateRow?.duplicate_group_count ||
          0,
      );

    if (duplicateCount > 0) {
      addAnomaly({
        id: "control_duplicate_pattern",
        anomalyType:
          "DUPLICATE_PATTERN",
        title:
          "Duplicate-pattern ledger activity",
        summary:
          `${duplicateCount} groups share the same date, account, debit and credit values.`,
        riskScore:
          Math.min(
            100,
            45 + duplicateCount * 7,
          ),
        amount: null,
        occurrenceCount:
          duplicateCount,
        evidenceRoute:
          "/finance-v2/ledger",
        evidenceFilters: {
          periodFrom,
          periodTo,
          pattern:
            "SAME_DATE_ACCOUNT_AMOUNT",
        },
      });
    }

    const zeroValueCount =
      Number(
        ledgerStats?.zero_value_count ||
          0,
      );

    if (zeroValueCount > 0) {
      addAnomaly({
        id: "control_zero_value_ledger",
        anomalyType:
          "ZERO_VALUE_LEDGER",
        title:
          "Zero-value ledger lines",
        summary:
          `${zeroValueCount} ledger lines have neither debit nor credit value.`,
        riskScore:
          Math.min(
            100,
            30 + zeroValueCount * 6,
          ),
        amount: 0,
        occurrenceCount:
          zeroValueCount,
        evidenceRoute:
          "/finance-v2/ledger",
        evidenceFilters: {
          periodFrom,
          periodTo,
          amount: "0",
        },
      });
    }

    const weekendCount =
      Number(
        ledgerStats?.weekend_count ||
          0,
      );

    if (weekendCount > 0) {
      addAnomaly({
        id: "control_weekend_posting",
        anomalyType:
          "WEEKEND_POSTING",
        title:
          "Weekend posting activity",
        summary:
          `${weekendCount} ledger lines were posted on Saturday or Sunday.`,
        riskScore:
          Math.min(
            100,
            20 + weekendCount * 4,
          ),
        amount: null,
        occurrenceCount:
          weekendCount,
        evidenceRoute:
          "/finance-v2/ledger",
        evidenceFilters: {
          periodFrom,
          periodTo,
          dayType: "WEEKEND",
        },
      });
    }

    if (
      topAccountSharePercent >= 35
    ) {
      addAnomaly({
        id: "control_account_concentration",
        anomalyType:
          "ACCOUNT_CONCENTRATION",
        title:
          "Ledger activity concentration",
        summary:
          `The largest account represents ${topAccountSharePercent.toFixed(
            1,
          )}% of total ledger activity.`,
        riskScore:
          Math.min(
            100,
            topAccountSharePercent,
          ),
        amount:
          topAmount,
        occurrenceCount: 1,
        evidenceRoute:
          "/finance-v2/ledger",
        evidenceFilters: {
          periodFrom,
          periodTo,
          analysis:
            "ACCOUNT_CONCENTRATION",
        },
      });
    }

    const salesSpikeCount =
      Number(
        salesSpikeRow?.occurrence_count ||
          0,
      );

    if (salesSpikeCount > 0) {
      addAnomaly({
        id: "control_sales_spike",
        anomalyType:
          "SALES_VALUE_SPIKE",
        title:
          "Sales invoice value spikes",
        summary:
          `${salesSpikeCount} posted sales invoices exceeded three times the 90-day average.`,
        riskScore:
          Math.min(
            100,
            30 + salesSpikeCount * 7,
          ),
        amount:
          Number(
            salesSpikeRow?.total_amount ||
              0,
          ),
        occurrenceCount:
          salesSpikeCount,
        evidenceRoute:
          "/finance-v2/transactions/sales-invoices",
        evidenceFilters: {
          periodFrom,
          periodTo,
          minimumAmount:
            String(
              Math.max(
                salesAverage * 3,
                1,
              ),
            ),
        },
      });
    }

    const purchaseSpikeCount =
      Number(
        purchaseSpikeRow?.occurrence_count ||
          0,
      );

    if (purchaseSpikeCount > 0) {
      addAnomaly({
        id: "control_purchase_spike",
        anomalyType:
          "PURCHASE_VALUE_SPIKE",
        title:
          "Purchase invoice value spikes",
        summary:
          `${purchaseSpikeCount} posted purchase invoices exceeded three times the 90-day average.`,
        riskScore:
          Math.min(
            100,
            30 + purchaseSpikeCount * 7,
          ),
        amount:
          Number(
            purchaseSpikeRow?.total_amount ||
              0,
          ),
        occurrenceCount:
          purchaseSpikeCount,
        evidenceRoute:
          "/finance-v2/transactions/purchase-invoices",
        evidenceFilters: {
          periodFrom,
          periodTo,
          minimumAmount:
            String(
              Math.max(
                purchaseAverage * 3,
                1,
              ),
            ),
        },
      });
    }

    anomalies.sort(
      (left, right) =>
        right.riskScore -
        left.riskScore,
    );

    const countByLevel = (
      level: FinanceControlRiskLevel,
    ) =>
      anomalies.filter(
        (item) =>
          item.riskLevel === level,
      ).length;

    const averageRiskScore =
      anomalies.length
        ? anomalies.reduce(
            (sum, item) =>
              sum + item.riskScore,
            0,
          ) / anomalies.length
        : 0;

    return {
      periodFrom,
      periodTo,
      currencyCode: "INR",
      summary: {
        totalAnomalies:
          anomalies.length,
        criticalCount:
          countByLevel("CRITICAL"),
        highCount:
          countByLevel("HIGH"),
        mediumCount:
          countByLevel("MEDIUM"),
        lowCount:
          countByLevel("LOW"),
        averageRiskScore,
        controlHealthScore:
          Math.max(
            0,
            100 -
              averageRiskScore,
          ),
      },
      metrics: {
        ledgerLineCount:
          Number(
            ledgerStats?.line_count ||
              0,
          ),
        highValueLedgerCount:
          highValueCount,
        duplicatePatternCount:
          duplicateCount,
        zeroValueLedgerCount:
          zeroValueCount,
        weekendPostingCount:
          weekendCount,
        topAccountSharePercent,
        salesSpikeCount,
        purchaseSpikeCount,
      },
      anomalies,
    };
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }): Promise<FinanceAnalyticsInsight[]> {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM finance_analytics_insights
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
        ORDER BY
          CASE severity
            WHEN 'CRITICAL' THEN 0
            WHEN 'HIGH' THEN 1
            WHEN 'MEDIUM' THEN 2
            WHEN 'LOW' THEN 3
            ELSE 4
          END,
          generated_at DESC
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .all<Row>();

    return (result.results || []).map(
      (row) => this.mapRow(row),
    );
  }

  async summary(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
  }) {
    const row = await this.db
      .prepare(
        `
        SELECT
          COUNT(*) AS total_count,
          SUM(CASE WHEN status = 'OPEN' THEN 1 ELSE 0 END) AS open_count,
          SUM(CASE WHEN severity IN ('HIGH', 'CRITICAL') AND status = 'OPEN'
            THEN 1 ELSE 0 END) AS priority_count,
          AVG(confidence) AS average_confidence,
          MAX(generated_at) AS last_generated_at
        FROM finance_analytics_insights
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
      )
      .first<Row>();

    return {
      totalCount: Number(row?.total_count || 0),
      openCount: Number(row?.open_count || 0),
      priorityCount: Number(row?.priority_count || 0),
      averageConfidence: Number(row?.average_confidence || 0),
      lastGeneratedAt: row?.last_generated_at
        ? String(row.last_generated_at)
        : null,
    };
  }

  async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    id: string;
    status: FinanceInsightStatus;
    notes?: string | null;
    userId: string | null;
  }) {
    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        UPDATE finance_analytics_insights
        SET status = ?,
            acknowledged_at = CASE
              WHEN ? = 'ACKNOWLEDGED' THEN ? ELSE acknowledged_at
            END,
            acknowledged_by = CASE
              WHEN ? = 'ACKNOWLEDGED' THEN ? ELSE acknowledged_by
            END,
            resolved_at = CASE
              WHEN ? IN ('RESOLVED', 'DISMISSED') THEN ? ELSE resolved_at
            END,
            resolved_by = CASE
              WHEN ? IN ('RESOLVED', 'DISMISSED') THEN ? ELSE resolved_by
            END,
            resolution_notes = ?,
            updated_at = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND id = ?
        `,
      )
      .bind(
        params.status,
        params.status,
        now,
        params.status,
        params.userId,
        params.status,
        now,
        params.status,
        params.userId,
        params.notes || null,
        now,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        params.id,
      )
      .run();

    return (await this.list(params)).find(
      (row) => row.id === params.id,
    ) || null;
  }

  private buildTrendInsight(params: {
    code: string;
    category: string;
    title: string;
    label: string;
    current: number;
    previous: number;
    count: number;
    source: FinanceInsightEvidence["source"];
    route: string;
    measure: string;
  }): InsightDraft {
    const variance = params.current - params.previous;
    const percent =
      params.previous === 0
        ? params.current === 0
          ? 0
          : 100
        : (variance / Math.abs(params.previous)) * 100;

    const absolutePercent = Math.abs(percent);
    const severity: FinanceInsightSeverity =
      absolutePercent >= 50
        ? "HIGH"
        : absolutePercent >= 20
          ? "MEDIUM"
          : absolutePercent >= 10
            ? "LOW"
            : "INFO";

    const direction =
      variance > 0
        ? "increased"
        : variance < 0
          ? "decreased"
          : "remained stable";

    return {
      insightCode: params.code,
      category: params.category,
      title: params.title,
      summary:
        `${params.label} ${direction} by ${absolutePercent.toFixed(1)}% versus the preceding 30-day period.`,
      explanation:
        `${params.count} qualifying records contributed to the latest-period measure. This signal is comparative and should be reviewed with its linked evidence before action.`,
      severity,
      confidence: params.count >= 10 ? 0.9 : params.count >= 3 ? 0.75 : 0.55,
      metricValue: params.current,
      comparisonValue: params.previous,
      varianceValue: variance,
      variancePercent: percent,
      currencyCode: "INR",
      evidence: [
        {
          source: params.source,
          sourceLabel: params.title,
          route: params.route,
          filters: {
            period: "LATEST_30_DAYS",
            comparisonPeriod: "PRECEDING_30_DAYS",
          },
          measure: params.measure,
        },
      ],
    };
  }

  private async upsert(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId: string;
    userId: string | null;
    draft: InsightDraft;
    now: string;
  }) {
    const existing = await this.db
      .prepare(
        `
        SELECT id
        FROM finance_analytics_insights
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND financial_year_id = ?
          AND insight_code = ?
        LIMIT 1
        `,
      )
      .bind(
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.financialYearId,
        params.draft.insightCode,
      )
      .first<{ id: string }>();

    const id =
      existing?.id ||
      `fai_${crypto.randomUUID().replace(/-/g, "")}`;

    const values = [
      params.draft.category,
      params.draft.title,
      params.draft.summary,
      params.draft.explanation,
      params.draft.severity,
      params.draft.confidence,
      params.draft.metricValue,
      params.draft.comparisonValue,
      params.draft.varianceValue,
      params.draft.variancePercent,
      params.draft.currencyCode,
      JSON.stringify(params.draft.evidence),
      params.now,
      params.now,
    ];

    if (existing) {
      await this.db
        .prepare(
          `
          UPDATE finance_analytics_insights
          SET category = ?,
              title = ?,
              summary = ?,
              explanation = ?,
              severity = ?,
              confidence = ?,
              metric_value = ?,
              comparison_value = ?,
              variance_value = ?,
              variance_percent = ?,
              currency_code = ?,
              evidence_json = ?,
              generated_at = ?,
              updated_at = ?
          WHERE id = ?
          `,
        )
        .bind(...values, id)
        .run();
    } else {
      await this.db
        .prepare(
          `
          INSERT INTO finance_analytics_insights (
            id,
            tenant_id,
            finance_tenant_id,
            organization_id,
            financial_year_id,
            insight_code,
            category,
            title,
            summary,
            explanation,
            severity,
            confidence,
            status,
            metric_value,
            comparison_value,
            variance_value,
            variance_percent,
            currency_code,
            evidence_json,
            generated_at,
            created_at,
            updated_at
          )
          VALUES (
            ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'OPEN',
            ?, ?, ?, ?, ?, ?, ?, ?, ?
          )
          `,
        )
        .bind(
          id,
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.financialYearId,
          params.draft.insightCode,
          ...values.slice(0, 12),
          params.now,
          params.now,
          params.now,
        )
        .run();
    }
  }

  private mapRow(row: Row): FinanceAnalyticsInsight {
    return {
      id: String(row.id),
      insightCode: String(row.insight_code),
      category: String(row.category),
      title: String(row.title),
      summary: String(row.summary),
      explanation: String(row.explanation),
      severity: String(row.severity) as FinanceInsightSeverity,
      confidence: Number(row.confidence || 0),
      status: String(row.status) as FinanceInsightStatus,
      metricValue: row.metric_value == null ? null : Number(row.metric_value),
      comparisonValue: row.comparison_value == null ? null : Number(row.comparison_value),
      varianceValue: row.variance_value == null ? null : Number(row.variance_value),
      variancePercent: row.variance_percent == null ? null : Number(row.variance_percent),
      currencyCode: row.currency_code ? String(row.currency_code) : null,
      evidence: JSON.parse(String(row.evidence_json || "[]")),
      generatedAt: String(row.generated_at),
      resolutionNotes: row.resolution_notes ? String(row.resolution_notes) : null,
    };
  }
}
