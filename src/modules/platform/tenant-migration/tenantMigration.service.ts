import { DatabaseDoctorService } from "../database-doctor/databaseDoctor.service";

export class TenantMigrationService {
  constructor(private db: D1Database) {}

  async getDashboard() {
    const [associations, doctorRuns, repairs, snapshots] = await Promise.all([
      this.listAssociations(),
      this.listLatestDoctorRuns(),
      this.listRepairHistory(),
      this.listSnapshots(),
    ]);

    const latestRunByAssociation = new Map<string, any>();

    for (const run of doctorRuns as any[]) {
      const associationId = String(run.association_id || "");

      if (!associationId) continue;

      if (!latestRunByAssociation.has(associationId)) {
        latestRunByAssociation.set(associationId, run);
      }
    }

    const rows = (associations as any[]).map((association: any) => {
      const associationId = String(association.id || "");
      const latestRun = latestRunByAssociation.get(associationId);

      const health = !latestRun
        ? "NOT_INSPECTED"
        : Number(latestRun.total_errors || 0) > 0
        ? "CRITICAL"
        : Number(latestRun.total_findings || 0) > 0
        ? "REPAIR_NEEDED"
        : "HEALTHY";

      return {
        association,
        latestRun: latestRun || null,
        health,
      };
    });

    return {
      summary: {
        associations: associations.length,
        healthy: rows.filter((row) => row.health === "HEALTHY").length,
        repairNeeded: rows.filter((row) => row.health === "REPAIR_NEEDED").length,
        critical: rows.filter((row) => row.health === "CRITICAL").length,
        notInspected: rows.filter((row) => row.health === "NOT_INSPECTED").length,
        repairs: repairs.length,
        snapshots: snapshots.length,
      },
      rows,
      recentRepairs: repairs.slice(0, 20),
      recentSnapshots: snapshots.slice(0, 20),
    };
  }

  async inspectTenant(associationId: string, userId?: string | null) {
    const doctor = new DatabaseDoctorService(this.db);

    const result = await doctor.run({
      associationId,
      scope: "ASSOCIATION",
      mode: "INSPECT",
      startedByUserId: userId || null,
    });

    await this.captureSnapshot({
      associationId,
      capturedByUserId: userId || null,
      source: "INSPECT",
    });

    return result;
  }

  async repairTenant(associationId: string, userId?: string | null) {
    const repairHistoryId = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO tenant_repair_history (
          id,
          association_id,
          repair_type,
          repair_summary,
          status,
          executed_by_user_id,
          started_at,
          created_at,
          updated_at
        )
        VALUES (?, ?, 'DATABASE_DOCTOR_REPAIR', 'Tenant repair started', 'STARTED', ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(repairHistoryId, associationId, userId || null)
      .run();

    try {
      await this.captureSnapshot({
        associationId,
        capturedByUserId: userId || null,
        source: "BEFORE_REPAIR",
      });

      const doctor = new DatabaseDoctorService(this.db);

      const result: any = await doctor.run({
        associationId,
        scope: "ASSOCIATION",
        mode: "REPAIR",
        startedByUserId: userId || null,
      });

      const runId = result?.run?.id || result?.id || null;

      await this.db
        .prepare(
          `
          UPDATE tenant_repair_history
          SET
            database_doctor_run_id = ?,
            repair_summary = ?,
            repair_details_json = ?,
            status = 'COMPLETED',
            completed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
          `
        )
        .bind(
          runId,
          "Tenant repair completed",
          JSON.stringify(result || {}),
          repairHistoryId
        )
        .run();

      return {
        repairHistoryId,
        result,
      };
    } catch (error: any) {
      await this.db
        .prepare(
          `
          UPDATE tenant_repair_history
          SET
            status = 'FAILED',
            completed_at = CURRENT_TIMESTAMP,
            error_message = ?,
            updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
          `
        )
        .bind(error?.message || String(error), repairHistoryId)
        .run();

      throw error;
    }
  }

  async verifyTenant(associationId: string, userId?: string | null) {
    const doctor = new DatabaseDoctorService(this.db);

    const result = await doctor.run({
      associationId,
      scope: "ASSOCIATION",
      mode: "INSPECT",
      startedByUserId: userId || null,
    });

    return {
      verifiedAt: new Date().toISOString(),
      result,
    };
  }

  async captureSnapshot(input: {
    associationId: string;
    capturedByUserId?: string | null;
    source?: string;
  }) {
    const snapshot = await this.inspectCurrentSchema();

    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO tenant_schema_snapshots (
          id,
          association_id,
          database_scope,
          database_name,
          snapshot_json,
          captured_by_user_id,
          captured_at,
          created_at
        )
        VALUES (?, ?, 'ASSOCIATION', ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        `
      )
      .bind(
        id,
        input.associationId,
        input.associationId,
        JSON.stringify({
          source: input.source || "MANUAL",
          snapshot,
        }),
        input.capturedByUserId || null
      )
      .run();

    return {
      id,
      snapshot,
    };
  }

  async getTenantReport(associationId: string) {
    const [association, doctorRuns, repairs, snapshots] = await Promise.all([
      this.getAssociation(associationId),
      this.listDoctorRunsForAssociation(associationId),
      this.listRepairHistoryForAssociation(associationId),
      this.listSnapshotsForAssociation(associationId),
    ]);

    return {
      association,
      doctorRuns,
      repairs,
      snapshots,
      latestRun: doctorRuns[0] || null,
      latestRepair: repairs[0] || null,
      latestSnapshot: snapshots[0] || null,
    };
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
          timezone,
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
          timezone,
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

  private async listLatestDoctorRuns() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM database_doctor_runs
        WHERE association_id IS NOT NULL
        ORDER BY started_at DESC
        LIMIT 500
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listDoctorRunsForAssociation(associationId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM database_doctor_runs
        WHERE association_id = ?
        ORDER BY started_at DESC
        LIMIT 50
        `
      )
      .bind(associationId)
      .all<any>();

    return result.results || [];
  }

  private async listRepairHistory() {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM tenant_repair_history
        ORDER BY started_at DESC
        LIMIT 100
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listRepairHistoryForAssociation(associationId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT *
        FROM tenant_repair_history
        WHERE association_id = ?
        ORDER BY started_at DESC
        LIMIT 50
        `
      )
      .bind(associationId)
      .all<any>();

    return result.results || [];
  }

  private async listSnapshots() {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          association_id,
          database_scope,
          database_name,
          captured_by_user_id,
          captured_at,
          created_at
        FROM tenant_schema_snapshots
        ORDER BY captured_at DESC
        LIMIT 100
        `
      )
      .all<any>();

    return result.results || [];
  }

  private async listSnapshotsForAssociation(associationId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT
          id,
          association_id,
          database_scope,
          database_name,
          captured_by_user_id,
          captured_at,
          created_at
        FROM tenant_schema_snapshots
        WHERE association_id = ?
        ORDER BY captured_at DESC
        LIMIT 50
        `
      )
      .bind(associationId)
      .all<any>();

    return result.results || [];
  }

  private async inspectCurrentSchema() {
    const tablesResult = await this.db
      .prepare(
        `
        SELECT
          name,
          sql
        FROM sqlite_master
        WHERE type = 'table'
          AND name NOT LIKE 'sqlite_%'
          AND LOWER(name) NOT LIKE '_cf_%'
        ORDER BY name
        `
      )
      .all<any>();

    const tables: any[] = [];

    for (const table of tablesResult.results || []) {
      const tableName = String(table.name || "");

      if (!tableName) continue;

      if (
        tableName.startsWith("sqlite_") ||
        tableName.toLowerCase().startsWith("_cf_")
      ) {
        continue;
      }

      try {
        const safeTableName = `"${tableName.replace(/"/g, '""')}"`;

        const columnsResult = await this.db
          .prepare(`PRAGMA table_info(${safeTableName})`)
          .all<any>();

        const indexesResult = await this.db
          .prepare(`PRAGMA index_list(${safeTableName})`)
          .all<any>();

        tables.push({
          name: tableName,
          sql: table.sql,
          columns: columnsResult.results || [],
          indexes: indexesResult.results || [],
        });
      } catch (error) {
        console.error(`Skipping schema inspection for table ${tableName}`, error);
      }
    }

    return {
      capturedAt: new Date().toISOString(),
      tableCount: tables.length,
      tables,
    };
  }
}