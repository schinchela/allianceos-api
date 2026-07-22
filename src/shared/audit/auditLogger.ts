export type AuditLogInput = {
  associationId?: string | null;
  moduleKey: string;
  moduleName?: string | null;
  entityType: string;
  entityId?: string | null;
  action: string;
  actionLabel?: string | null;
  actionByUserId?: string | null;
  actionByName?: string | null;
  actionByEmail?: string | null;
  oldValue?: any;
  newValue?: any;
  metadata?: any;
  remarks?: string | null;
  severity?: "INFO" | "WARNING" | "CRITICAL";
  ipAddress?: string | null;
  userAgent?: string | null;
};

export async function writeAuditLog(db: D1Database, input: AuditLogInput) {
  await db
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
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `
    )
    .bind(
      crypto.randomUUID(),
      input.associationId || "",
      input.moduleKey,
      input.entityType,
      input.entityId || null,
      input.action,
      input.actionLabel || input.moduleName || input.action,
      input.actionByUserId || null,
      input.actionByName || null,
      input.actionByEmail || null,
      input.oldValue ? JSON.stringify(input.oldValue) : null,
      input.newValue ? JSON.stringify(input.newValue) : null,
      input.metadata
        ? JSON.stringify(input.metadata)
        : input.severity
          ? JSON.stringify({ severity: input.severity })
          : null,
      input.remarks || null,
      input.ipAddress || null,
      input.userAgent || null
    )
    .run();
}

export function getAuditActor(c: any) {
  const user = c.get("user") || {};

  return {
    actionByUserId:
      c.get("userId") ||
      user.sub ||
      user.id ||
      c.req.header("x-user-id") ||
      null,

    actionByName:
      user.name ||
      user.email ||
      c.get("email") ||
      null,

    actionByEmail:
      user.email ||
      c.get("email") ||
      null,

    ipAddress:
      c.req.header("cf-connecting-ip") ||
      c.req.header("x-forwarded-for") ||
      null,

    userAgent: c.req.header("user-agent") || null,
  };
}