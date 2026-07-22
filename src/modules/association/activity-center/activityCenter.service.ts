export class ActivityCenterService {
  constructor(private db: D1Database) {}

  async getFeed(associationId: string, limit = 100) {
    const feed: any[] = [];

    await this.loadApprovalActivity(feed, associationId);
    await this.loadEscalationActivity(feed, associationId);
    await this.loadAuditActivity(feed, associationId);

    return feed
      .sort(
        (a, b) =>
          new Date(b.event_date || b.created_at).getTime() -
          new Date(a.event_date || a.created_at).getTime()
      )
      .slice(0, limit);
  }

  private async loadApprovalActivity(
    feed: any[],
    associationId: string
  ) {
    try {
      const result = await this.db
        .prepare(
          `
          SELECT
            'APPROVAL' AS source,
            request_number,
            action,
            action_by_name,
            remarks,
            action_at AS event_date
          FROM approval_engine_history
          WHERE association_id = ?
          ORDER BY action_at DESC
          LIMIT 50
          `
        )
        .bind(associationId)
        .all();

      for (const row of result.results || []) {
        feed.push({
          source: "APPROVAL",
          title: row.action || "Approval Action",
          description: row.request_number,
          actor: row.action_by_name,
          event_date: row.event_date,
          raw: row,
        });
      }
    } catch {}
  }

  private async loadEscalationActivity(
    feed: any[],
    associationId: string
  ) {
    try {
      const result = await this.db
        .prepare(
          `
          SELECT
            escalation_code,
            escalation_name,
            escalation_level,
            status,
            created_at
          FROM approvals_escalation_instances
          WHERE association_id = ?
          ORDER BY created_at DESC
          LIMIT 50
          `
        )
        .bind(associationId)
        .all();

      for (const row of result.results || []) {
        feed.push({
          source: "ESCALATION",
          title: row.escalation_name,
          description: row.escalation_code,
          actor: row.escalation_level,
          event_date: row.created_at,
          raw: row,
        });
      }
    } catch {}
  }

  private async loadAuditActivity(
    feed: any[],
    associationId: string
  ) {
    try {
      const result = await this.db
        .prepare(
          `
          SELECT
            module_name,
            entity_type,
            action,
            action_by_name,
            created_at
          FROM administration_audit_log
          WHERE association_id = ?
          ORDER BY created_at DESC
          LIMIT 100
          `
        )
        .bind(associationId)
        .all();

      for (const row of result.results || []) {
        feed.push({
          source: "AUDIT",
          title: row.action,
          description: `${row.module_name} • ${row.entity_type}`,
          actor: row.action_by_name,
          event_date: row.created_at,
          raw: row,
        });
      }
    } catch {}
  }
}