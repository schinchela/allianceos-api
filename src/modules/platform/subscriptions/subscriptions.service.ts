export class SubscriptionsService {
  constructor(private db: D1Database) {}

  async getDashboard() {
    const [plans, subscriptions, invoices, associations] = await Promise.all([
      this.listPlans(),
      this.listSubscriptions(),
      this.listInvoices(),
      this.listAssociations(),
    ]);

    const subscribedAssociationIds = new Set(
      subscriptions.map((item: any) => String(item.association_id || ""))
    );

    const rows = associations.map((association: any) => {
      const subscription =
        subscriptions.find(
          (item: any) => String(item.association_id) === String(association.id)
        ) || null;

      return {
        association,
        subscription,
        status: subscription?.status || "NOT_SUBSCRIBED",
      };
    });

    return {
      summary: {
        plans: plans.length,
        associations: associations.length,
        subscribed: subscribedAssociationIds.size,
        trial: subscriptions.filter((item: any) => item.status === "TRIAL").length,
        active: subscriptions.filter((item: any) => item.status === "ACTIVE").length,
        overdue: subscriptions.filter((item: any) => item.status === "OVERDUE").length,
        cancelled: subscriptions.filter((item: any) => item.status === "CANCELLED").length,
        invoices: invoices.length,
        unpaidInvoices: invoices.filter((item: any) => item.status !== "PAID").length,
      },
      plans,
      rows,
      recentInvoices: invoices.slice(0, 20),
    };
  }

  async listPlans() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM subscription_plans
        WHERE is_active = 1
        ORDER BY sort_order, plan_name
        `
      )
      .all<any>();

    return result.results || [];
  }

  async getSubscription(associationId: string) {
    const association = await this.getAssociation(associationId);

    const subscription = await this.db
      .prepare(
        `
        SELECT
          s.*,
          p.plan_name,
          p.description AS plan_description,
          p.max_users,
          p.max_storage_mb
        FROM association_subscriptions s
        LEFT JOIN subscription_plans p
          ON p.id = s.plan_id
          OR p.plan_key = s.plan_key
        WHERE s.association_id = ?
        LIMIT 1
        `
      )
      .bind(associationId)
      .first<any>();

    const invoices = await this.listInvoicesForAssociation(associationId);
    const usage = await this.getLatestUsage(associationId);

    return {
      association,
      subscription,
      invoices,
      usage,
    };
  }

  async assignPlan(
    associationId: string,
    payload: {
      planId?: string;
      planKey?: string;
      status?: string;
      billingCycle?: string;
      amount?: number;
      notes?: string;
    }
  ) {
    const plan = await this.findPlan(payload.planId, payload.planKey);

    if (!plan) {
      throw new Error("Subscription plan not found.");
    }

    const id = crypto.randomUUID();
    const now = new Date();
    const trialDays = Number(plan.trial_days || 14);
    const trialEnd = new Date(now);
    trialEnd.setDate(trialEnd.getDate() + trialDays);

    await this.db
      .prepare(
        `
        INSERT INTO association_subscriptions (
          id,
          association_id,
          plan_id,
          plan_key,
          status,
          billing_cycle,
          currency,
          amount,
          trial_start_date,
          trial_end_date,
          current_period_start,
          current_period_end,
          renewal_date,
          notes,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT(association_id)
        DO UPDATE SET
          plan_id = excluded.plan_id,
          plan_key = excluded.plan_key,
          status = excluded.status,
          billing_cycle = excluded.billing_cycle,
          currency = excluded.currency,
          amount = excluded.amount,
          trial_start_date = excluded.trial_start_date,
          trial_end_date = excluded.trial_end_date,
          current_period_start = excluded.current_period_start,
          current_period_end = excluded.current_period_end,
          renewal_date = excluded.renewal_date,
          notes = excluded.notes,
          updated_at = CURRENT_TIMESTAMP
        `
      )
      .bind(
        id,
        associationId,
        plan.id,
        plan.plan_key,
        payload.status || "TRIAL",
        payload.billingCycle || plan.billing_cycle || "MONTHLY",
        plan.currency || "INR",
        payload.amount ?? Number(plan.base_price || 0),
        now.toISOString().slice(0, 10),
        trialEnd.toISOString().slice(0, 10),
        now.toISOString().slice(0, 10),
        trialEnd.toISOString().slice(0, 10),
        trialEnd.toISOString().slice(0, 10),
        payload.notes || null
      )
      .run();

    return this.getSubscription(associationId);
  }

  async updateStatus(
    associationId: string,
    payload: {
      status: string;
      notes?: string;
    }
  ) {
    await this.db
      .prepare(
        `
        UPDATE association_subscriptions
        SET
          status = ?,
          notes = COALESCE(?, notes),
          updated_at = CURRENT_TIMESTAMP
        WHERE association_id = ?
        `
      )
      .bind(payload.status, payload.notes || null, associationId)
      .run();

    return this.getSubscription(associationId);
  }

  async captureUsage(associationId: string) {
    const [usersCount, modulesCount] = await Promise.all([
      this.countRows("users", "association_id = ?", [associationId]),
      this.countRows("association_modules", "association_id = ?", [associationId]),
    ]);

    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO subscription_usage_snapshots (
          id,
          association_id,
          users_count,
          enabled_modules_count,
          captured_at,
          created_at
        )
        VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(id, associationId, usersCount, modulesCount)
      .run();

    return this.getLatestUsage(associationId);
  }

  private async listSubscriptions() {
    const result = await this.db
      .prepare(
        `
        SELECT
          s.*,
          p.plan_name,
          a.name AS association_name,
          a.slug AS association_slug,
          a.domain AS association_domain
        FROM association_subscriptions s
        LEFT JOIN subscription_plans p
          ON p.id = s.plan_id
          OR p.plan_key = s.plan_key
        LEFT JOIN associations a
          ON a.id = s.association_id
        ORDER BY s.updated_at DESC
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listInvoices() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM subscription_invoices
        ORDER BY invoice_date DESC, created_at DESC
        LIMIT 100
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listInvoicesForAssociation(associationId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM subscription_invoices
        WHERE association_id = ?
        ORDER BY invoice_date DESC, created_at DESC
        LIMIT 50
        `
      )
      .bind(associationId)
      .all<any>();

    return result.results || [];
  }

  private async listAssociations() {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          name,
          slug,
          domain,
          status,
          currency,
          created_at
        FROM associations
        ORDER BY created_at DESC
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async getAssociation(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          id,
          name,
          slug,
          domain,
          status,
          currency,
          created_at,
          updated_at
        FROM associations
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(associationId)
      .first<any>();
  }

  private async findPlan(planId?: string, planKey?: string) {
    if (planId) {
      const plan = await this.db
        .prepare(
          `
          SELECT *
          FROM subscription_plans
          WHERE id = ?
          LIMIT 1
          `
        )
        .bind(planId)
        .first<any>();

      if (plan) return plan;
    }

    if (planKey) {
      const plan = await this.db
        .prepare(
          `
          SELECT *
          FROM subscription_plans
          WHERE plan_key = ?
          LIMIT 1
          `
        )
        .bind(planKey)
        .first<any>();

      if (plan) return plan;
    }

    return null;
  }

  private async getLatestUsage(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM subscription_usage_snapshots
        WHERE association_id = ?
        ORDER BY captured_at DESC
        LIMIT 1
        `
      )
      .bind(associationId)
      .first<any>();
  }

  private async countRows(
    tableName: string,
    whereSql: string,
    values: any[]
  ) {
    try {
      const row = await this.db
        .prepare(
          `
          SELECT COUNT(*) AS count
          FROM ${tableName}
          WHERE ${whereSql}
          `
        )
        .bind(...values)
        .first<any>();

      return Number(row?.count || 0);
    } catch {
      return 0;
    }
  }
}