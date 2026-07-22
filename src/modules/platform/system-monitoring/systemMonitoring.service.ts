export class SystemMonitoringService {
  constructor(private db: D1Database) {}

  async getDashboard() {
    const [healthChecks, events, jobs, databaseDoctorRuns, tenantRepairs] =
      await Promise.all([
        this.listHealthChecks(),
        this.listEvents(),
        this.listJobRuns(),
        this.listDatabaseDoctorRuns(),
        this.listTenantRepairs(),
      ]);

    return {
      summary: {
        healthChecks: healthChecks.length,
        okChecks: healthChecks.filter((item: any) => item.status === "OK").length,
        warningChecks: healthChecks.filter((item: any) => item.status === "WARNING").length,
        criticalChecks: healthChecks.filter((item: any) => item.status === "CRITICAL").length,
        openEvents: events.filter((item: any) => item.status === "OPEN").length,
        criticalEvents: events.filter((item: any) => item.severity === "CRITICAL").length,
        failedJobs: jobs.filter((item: any) => item.status === "FAILED").length,
        databaseDoctorFailures: databaseDoctorRuns.filter((item: any) => item.status === "FAILED").length,
        tenantRepairFailures: tenantRepairs.filter((item: any) => item.status === "FAILED").length,
      },
      healthChecks,
      events,
      jobs,
      databaseDoctorRuns,
      tenantRepairs,
    };
  }

  async runHealthCheck() {
    const results = [];

    results.push(await this.checkTable("users", "Users Table", "SECURITY"));
    results.push(await this.checkTable("associations", "Associations Table", "TENANTS"));
    results.push(await this.checkTable("platform_modules", "Platform Modules", "MODULES"));
    results.push(await this.checkTable("user_module_access", "Access Matrix", "SECURITY"));
    results.push(await this.checkTable("database_doctor_runs", "Database Doctor", "DATABASE"));
    results.push(await this.checkTable("tenant_repair_history", "Tenant Repair History", "DATABASE"));
    results.push(await this.checkTable("association_subscriptions", "Subscriptions", "COMMERCIAL"));

    return {
      checkedAt: new Date().toISOString(),
      results,
    };
  }

  async resolveEvent(eventId: string, userId?: string | null) {
    await this.db
      .prepare(
        `
        UPDATE system_monitoring_events
        SET
          status = 'RESOLVED',
          resolved_at = CURRENT_TIMESTAMP,
          resolved_by_user_id = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(userId || null, eventId)
      .run();

    return true;
  }

  private async checkTable(
    tableName: string,
    checkName: string,
    checkGroup: string
  ) {
    const checkKey = `TABLE_${tableName.toUpperCase()}`;

    try {
      const row = await this.db
        .prepare(
          `
          SELECT name
          FROM sqlite_master
          WHERE type = 'table'
          AND name = ?
          `
        )
        .bind(tableName)
        .first<any>();

      const exists = !!row;

      await this.upsertHealthCheck({
        checkKey,
        checkName,
        checkGroup,
        status: exists ? "OK" : "CRITICAL",
        severity: exists ? "INFO" : "CRITICAL",
        message: exists
          ? `${checkName} is available.`
          : `${checkName} is missing.`,
      });

      if (!exists) {
        await this.createEvent({
          eventType: "MISSING_TABLE",
          eventGroup: checkGroup,
          severity: "CRITICAL",
          title: `${checkName} missing`,
          message: `${tableName} table was not found.`,
          source: "SYSTEM_MONITORING",
        });
      }

      return {
        checkKey,
        checkName,
        status: exists ? "OK" : "CRITICAL",
      };
    } catch (error: any) {
      await this.upsertHealthCheck({
        checkKey,
        checkName,
        checkGroup,
        status: "CRITICAL",
        severity: "CRITICAL",
        message: error?.message || String(error),
      });

      return {
        checkKey,
        checkName,
        status: "CRITICAL",
        error: error?.message || String(error),
      };
    }
  }

  private async upsertHealthCheck(input: {
    checkKey: string;
    checkName: string;
    checkGroup: string;
    status: string;
    severity: string;
    message: string;
  }) {
    await this.db
      .prepare(
        `
        INSERT INTO system_health_checks (
          id,
          check_key,
          check_name,
          check_group,
          status,
          severity,
          message,
          last_checked_at,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT(check_key)
        DO UPDATE SET
          check_name = excluded.check_name,
          check_group = excluded.check_group,
          status = excluded.status,
          severity = excluded.severity,
          message = excluded.message,
          last_checked_at = CURRENT_TIMESTAMP,
          updated_at = CURRENT_TIMESTAMP
        `
      )
      .bind(
        crypto.randomUUID(),
        input.checkKey,
        input.checkName,
        input.checkGroup,
        input.status,
        input.severity,
        input.message
      )
      .run();
  }

  private async createEvent(input: {
    eventType: string;
    eventGroup: string;
    severity: string;
    title: string;
    message?: string | null;
    source?: string | null;
    associationId?: string | null;
  }) {
    const existing = await this.db
      .prepare(
        `
        SELECT id
        FROM system_monitoring_events
        WHERE event_type = ?
        AND title = ?
        AND status = 'OPEN'
        LIMIT 1
        `
      )
      .bind(input.eventType, input.title)
      .first<any>();

    if (existing) return existing.id;

    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO system_monitoring_events (
          id,
          event_type,
          event_group,
          severity,
          status,
          title,
          message,
          source,
          association_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(
        id,
        input.eventType,
        input.eventGroup,
        input.severity,
        input.title,
        input.message || null,
        input.source || null,
        input.associationId || null
      )
      .run();

    return id;
  }

  private async listHealthChecks() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM system_health_checks
        WHERE is_active = 1
        ORDER BY check_group, check_name
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listEvents() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM system_monitoring_events
        ORDER BY created_at DESC
        LIMIT 100
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listJobRuns() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM system_job_runs
        ORDER BY started_at DESC
        LIMIT 100
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listDatabaseDoctorRuns() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM database_doctor_runs
        ORDER BY started_at DESC
        LIMIT 50
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listTenantRepairs() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM tenant_repair_history
        ORDER BY started_at DESC
        LIMIT 50
        `
      )
      .all<any>();

    return result.results || [];
  }
}