export type BiometricSyncType =
  | "DEVICE_SYNC"
  | "CSV_IMPORT"
  | "API_PUSH"
  | "MANUAL";

export type BiometricSyncSourceType =
  | "eSSL"
  | "ZKTeco"
  | "Matrix"
  | "CSV_IMPORT"
  | "API_PUSH"
  | "MANUAL";

export type BiometricSyncStatus =
  | "RUNNING"
  | "SUCCESS"
  | "PARTIAL_SUCCESS"
  | "FAILED";

export type BiometricSyncHistoryInput = {
  biometricDeviceId?: string | null;
  syncType?: BiometricSyncType;
  sourceType?: BiometricSyncSourceType;
  sourceReference?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
  status?: BiometricSyncStatus;
  totalRecords?: number;
  importedRecords?: number;
  duplicateRecords?: number;
  errorRecords?: number;
  ignoredRecords?: number;
  processingMessage?: string | null;
  errorDetails?: unknown;
};

function nowIso() {
  return new Date().toISOString();
}

function nullableText(value: unknown): string | null {
  const normalized = String(value ?? "").trim();
  return normalized ? normalized : null;
}

function numberOrZero(value: unknown): number {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) ? numeric : 0;
}

export class BiometricSyncHistoryService {
  constructor(private readonly db: D1Database) {}

  async list(tenantId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          sh.*,
          d.device_name,
          d.device_code
        FROM hr_biometric_sync_history sh
        LEFT JOIN hr_biometric_devices d
          ON d.id = sh.biometric_device_id
        WHERE sh.tenant_id = ?
        ORDER BY sh.started_at DESC
        `
      )
      .bind(tenantId)
      .all();
  }

  async getById(tenantId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT
          sh.*,
          d.device_name,
          d.device_code
        FROM hr_biometric_sync_history sh
        LEFT JOIN hr_biometric_devices d
          ON d.id = sh.biometric_device_id
        WHERE sh.tenant_id = ?
          AND sh.id = ?
        `
      )
      .bind(tenantId, id)
      .first();
  }

  async create(
    tenantId: string,
    input: BiometricSyncHistoryInput,
    actorId?: string | null
  ) {
    const id = `bio_sync_${crypto.randomUUID()}`;
    const timestamp = nowIso();
    const startedAt = nullableText(input.startedAt) || timestamp;

    await this.db
      .prepare(
        `
        INSERT INTO hr_biometric_sync_history (
          id,
          tenant_id,
          biometric_device_id,
          sync_type,
          source_type,
          source_reference,
          started_at,
          completed_at,
          status,
          total_records,
          imported_records,
          duplicate_records,
          error_records,
          ignored_records,
          processing_message,
          error_details,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        tenantId,
        input.biometricDeviceId || null,
        input.syncType || "MANUAL",
        input.sourceType || "MANUAL",
        nullableText(input.sourceReference),
        startedAt,
        nullableText(input.completedAt),
        input.status || "RUNNING",
        numberOrZero(input.totalRecords),
        numberOrZero(input.importedRecords),
        numberOrZero(input.duplicateRecords),
        numberOrZero(input.errorRecords),
        numberOrZero(input.ignoredRecords),
        nullableText(input.processingMessage),
        input.errorDetails ? JSON.stringify(input.errorDetails) : null,
        timestamp,
        actorId || null,
        timestamp,
        actorId || null
      )
      .run();

    return await this.getById(tenantId, id);
  }

  async update(
    tenantId: string,
    id: string,
    input: BiometricSyncHistoryInput,
    actorId?: string | null
  ) {
    const existing = await this.getById(tenantId, id);

    if (!existing) {
      throw new Error("Biometric sync history record not found.");
    }

    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        UPDATE hr_biometric_sync_history
        SET
          biometric_device_id = ?,
          sync_type = ?,
          source_type = ?,
          source_reference = ?,
          started_at = ?,
          completed_at = ?,
          status = ?,
          total_records = ?,
          imported_records = ?,
          duplicate_records = ?,
          error_records = ?,
          ignored_records = ?,
          processing_message = ?,
          error_details = ?,
          updated_at = ?,
          updated_by = ?
        WHERE tenant_id = ?
          AND id = ?
        `
      )
      .bind(
        input.biometricDeviceId || null,
        input.syncType || "MANUAL",
        input.sourceType || "MANUAL",
        nullableText(input.sourceReference),
        nullableText(input.startedAt) || (existing as any).started_at,
        nullableText(input.completedAt),
        input.status || "RUNNING",
        numberOrZero(input.totalRecords),
        numberOrZero(input.importedRecords),
        numberOrZero(input.duplicateRecords),
        numberOrZero(input.errorRecords),
        numberOrZero(input.ignoredRecords),
        nullableText(input.processingMessage),
        input.errorDetails ? JSON.stringify(input.errorDetails) : null,
        timestamp,
        actorId || null,
        tenantId,
        id
      )
      .run();

    return await this.getById(tenantId, id);
  }

  async delete(tenantId: string, id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_biometric_sync_history
        WHERE tenant_id = ?
          AND id = ?
        `
      )
      .bind(tenantId, id)
      .run();

    return { success: true };
  }
}