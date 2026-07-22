type BackupStatus = "PENDING" | "RUNNING" | "SUCCESS" | "FAILED";
type BackupType = "MANUAL" | "SCHEDULED" | "PRE_RESTORE";

type Env = {
  DB: any;
  STORAGE_BUCKET: any;
};

function nowIso() {
  return new Date().toISOString();
}

function addHours(hours: number) {
  const date = new Date();
  date.setHours(date.getHours() + hours);
  return date.toISOString();
}

export class DatabaseBackupsService {
  private env: Env;

  constructor(env: Env) {
    this.env = env;
  }

  async getSettings(associationId = "platform") {
    const existing = await this.env.DB.prepare(
      `
      SELECT *
      FROM platform_backup_settings
      WHERE association_id = ?
      LIMIT 1
      `
    )
      .bind(associationId)
      .first();

    if (existing) return existing;

    const id = crypto.randomUUID();

    await this.env.DB.prepare(
      `
      INSERT INTO platform_backup_settings (
        id,
        association_id,
        backup_frequency_hours,
        retention_days,
        is_enabled,
        next_backup_at,
        created_at,
        updated_at
      )
      VALUES (?, ?, 24, 30, 1, ?, datetime('now'), datetime('now'))
      `
    )
      .bind(id, associationId, addHours(24))
      .run();

    return this.env.DB.prepare(
      `
      SELECT *
      FROM platform_backup_settings
      WHERE id = ?
      LIMIT 1
      `
    )
      .bind(id)
      .first();
  }

  async updateSettings(input: {
    association_id?: string;
    backup_frequency_hours: number;
    retention_days: number;
    is_enabled: number;
  }) {
    const associationId = input.association_id || "platform";
    const existing: any = await this.getSettings(associationId);
    const frequencyHours = Number(input.backup_frequency_hours || 24);

    await this.env.DB.prepare(
      `
      UPDATE platform_backup_settings
      SET
        backup_frequency_hours = ?,
        retention_days = ?,
        is_enabled = ?,
        next_backup_at = ?,
        updated_at = datetime('now')
      WHERE id = ?
      `
    )
      .bind(
        frequencyHours,
        Number(input.retention_days || 30),
        Number(input.is_enabled ?? 1),
        addHours(frequencyHours),
        existing.id
      )
      .run();

    return this.getSettings(associationId);
  }

  async listRuns() {
    return this.env.DB.prepare(
      `
      SELECT *
      FROM platform_backup_runs
      ORDER BY created_at DESC
      LIMIT 100
      `
    ).all();
  }

  async createBackup(input: {
    association_id?: string;
    backup_type: BackupType;
    created_by?: string | null;
  }) {
    const associationId = input.association_id || "platform";
    const backupId = crypto.randomUUID();
    const timestamp = nowIso().replace(/[:.]/g, "-");
    const fileName = `${associationId}-${timestamp}.json`;
    const storageKey = `database-backups/${associationId}/${fileName}`;

    await this.env.DB.prepare(
      `
      INSERT INTO platform_backup_runs (
        id,
        association_id,
        backup_type,
        status,
        storage_key,
        file_name,
        started_at,
        created_by,
        created_at
      )
      VALUES (?, ?, ?, 'RUNNING', ?, ?, datetime('now'), ?, datetime('now'))
      `
    )
      .bind(
        backupId,
        associationId,
        input.backup_type,
        storageKey,
        fileName,
        input.created_by || null
      )
      .run();

    try {
      const payload = {
        backup_id: backupId,
        association_id: associationId,
        backup_type: input.backup_type,
        created_at: nowIso(),
        note:
          "Placeholder backup metadata. Full D1 SQL export will be wired through Cloudflare D1 API/export job.",
      };

      const body = JSON.stringify(payload, null, 2);

      await this.env.STORAGE_BUCKET.put(storageKey, body, {
        httpMetadata: {
          contentType: "application/json",
        },
      });

      await this.env.DB.prepare(
        `
        UPDATE platform_backup_runs
        SET
          status = 'SUCCESS',
          file_size = ?,
          completed_at = datetime('now')
        WHERE id = ?
        `
      )
        .bind(body.length, backupId)
        .run();

      const settings: any = await this.getSettings(associationId);

      await this.env.DB.prepare(
        `
        UPDATE platform_backup_settings
        SET
          last_backup_at = datetime('now'),
          next_backup_at = ?,
          updated_at = datetime('now')
        WHERE id = ?
        `
      )
        .bind(addHours(Number(settings.backup_frequency_hours || 24)), settings.id)
        .run();

      return {
        id: backupId,
        status: "SUCCESS" as BackupStatus,
        storage_key: storageKey,
      };
    } catch (error: any) {
      await this.env.DB.prepare(
        `
        UPDATE platform_backup_runs
        SET
          status = 'FAILED',
          error_message = ?,
          completed_at = datetime('now')
        WHERE id = ?
        `
      )
        .bind(error?.message || "Backup failed.", backupId)
        .run();

      return {
        id: backupId,
        status: "FAILED" as BackupStatus,
        error: error?.message || "Backup failed.",
      };
    }
  }

  async runDueScheduledBackups() {
    const settings = await this.env.DB.prepare(
      `
      SELECT *
      FROM platform_backup_settings
      WHERE is_enabled = 1
        AND (
          next_backup_at IS NULL
          OR datetime(next_backup_at) <= datetime('now')
        )
      `
    ).all();

    const results = [];

    for (const setting of settings.results || []) {
      const result = await this.createBackup({
        association_id: setting.association_id,
        backup_type: "SCHEDULED",
        created_by: "system-cron",
      });

      results.push(result);
    }

    return results;
  }

  async listRestoreRuns() {
    return this.env.DB.prepare(
      `
      SELECT *
      FROM platform_restore_runs
      ORDER BY created_at DESC
      LIMIT 100
      `
    ).all();
  }
}