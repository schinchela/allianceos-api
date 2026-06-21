export class AuditService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM administration_audit_log
        WHERE association_id = ?
        ORDER BY created_at DESC
        LIMIT 300
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM administration_audit_log
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();
  }

  async create(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO administration_audit_log (
          id,
          association_id,
          module_key,
          entity_type,
          entity_id,
          action,
          action_label,
          actor_id,
          actor_name,
          actor_email,
          before_json,
          after_json,
          metadata_json,
          remarks,
          ip_address,
          user_agent,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        String(body.module_key || "ADMINISTRATION").trim().toUpperCase(),
        String(body.entity_type || "GENERAL").trim().toUpperCase(),
        body.entity_id || null,
        String(body.action || "EVENT").trim().toUpperCase(),
        body.action_label || null,
        body.actor_id || null,
        body.actor_name || null,
        body.actor_email || null,
        body.before_json || null,
        body.after_json || null,
        body.metadata_json || null,
        body.remarks || null,
        body.ip_address || null,
        body.user_agent || null
      )
      .run();

    return { id };
  }

  async listByEntity(
  associationId: string,
  moduleKey: string,
  entityType: string,
  entityId: string
) {
  return this.db
    .prepare(
      `
      SELECT *
      FROM administration_audit_log
      WHERE association_id = ?
        AND module_key = ?
        AND entity_type = ?
        AND entity_id = ?
      ORDER BY created_at DESC
      `
    )
    .bind(
      associationId,
      String(moduleKey || "").trim().toUpperCase(),
      String(entityType || "").trim().toUpperCase(),
      entityId
    )
    .all();
}

  async summary(associationId: string) {
    const byModule = await this.db
      .prepare(
        `
        SELECT
          module_key,
          COUNT(*) AS total
        FROM administration_audit_log
        WHERE association_id = ?
        GROUP BY module_key
        ORDER BY total DESC
        `
      )
      .bind(associationId)
      .all();

    const byAction = await this.db
      .prepare(
        `
        SELECT
          action,
          COUNT(*) AS total
        FROM administration_audit_log
        WHERE association_id = ?
        GROUP BY action
        ORDER BY total DESC
        `
      )
      .bind(associationId)
      .all();

    const recent = await this.db
      .prepare(
        `
        SELECT *
        FROM administration_audit_log
        WHERE association_id = ?
        ORDER BY created_at DESC
        LIMIT 20
        `
      )
      .bind(associationId)
      .all();

    return {
      byModule: byModule.results || [],
      byAction: byAction.results || [],
      recent: recent.results || [],
    };
  }
}