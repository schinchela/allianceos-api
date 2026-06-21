export type BiometricPunchDirection = "IN" | "OUT" | "BREAK_IN" | "BREAK_OUT" | "UNKNOWN";

export type BiometricLogSourceType = "eSSL" | "ZKTeco" | "Matrix" | "CSV_IMPORT" | "API_PUSH" | "MANUAL";

export type BiometricLogProcessingStatus =
  | "PENDING"
  | "MATCHED"
  | "UNMATCHED"
  | "PROCESSED"
  | "ERROR"
  | "IGNORED";

export type BiometricLogInput = {
  biometricDeviceId?: string | null;
  enrollmentId: string;
  punchTime: string;
  punchDirection?: BiometricPunchDirection;
  sourceType?: BiometricLogSourceType;
  sourceReference?: string | null;
  rawPayload?: unknown;
};

function nowIso() {
  return new Date().toISOString();
}

function normalizeText(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const normalized = normalizeText(value);
  return normalized ? normalized : null;
}

export class BiometricLogsService {
  constructor(private readonly db: D1Database) {}

  async list(tenantId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          bl.*,
          d.device_name,
          d.device_code,
          eb.id AS matched_employee_biometric_id,
          e.employee_number AS employee_code,
          e.display_name AS employee_name
        FROM hr_biometric_logs bl
        LEFT JOIN hr_biometric_devices d
          ON d.id = bl.biometric_device_id
        LEFT JOIN hr_employee_biometrics eb
          ON eb.id = bl.employee_biometric_id
        LEFT JOIN hr_employees e
          ON e.id = bl.employee_id
        WHERE bl.tenant_id = ?
        ORDER BY bl.punch_time DESC
        `
      )
      .bind(tenantId)
      .all();
  }

  async create(tenantId: string, input: BiometricLogInput, actorId?: string | null) {
    const enrollmentId = normalizeText(input.enrollmentId);

    if (!enrollmentId) {
      throw new Error("Enrollment ID is required.");
    }

    if (!normalizeText(input.punchTime)) {
      throw new Error("Punch time is required.");
    }

    const match = await this.findEmployeeMatch(
      input.biometricDeviceId || null,
      enrollmentId
    );

    const id = `bio_log_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    const processingStatus = match ? "MATCHED" : "UNMATCHED";
    const processingMessage = match
      ? "Employee biometric mapping matched."
      : "No employee biometric mapping found for enrollment ID.";

    await this.db
      .prepare(
        `
        INSERT INTO hr_biometric_logs (
          id,
          tenant_id,
          biometric_device_id,
          employee_biometric_id,
          employee_id,
          enrollment_id,
          punch_time,
          punch_direction,
          source_type,
          source_reference,
          raw_payload,
          processing_status,
          processing_message,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        tenantId,
        input.biometricDeviceId || null,
        match?.employee_biometric_id || null,
        match?.employee_id || null,
        enrollmentId,
        input.punchTime,
        input.punchDirection || "UNKNOWN",
        input.sourceType || "MANUAL",
        nullableText(input.sourceReference),
        input.rawPayload ? JSON.stringify(input.rawPayload) : null,
        processingStatus,
        processingMessage,
        timestamp,
        actorId || null,
        timestamp,
        actorId || null
      )
      .run();

    return await this.getById(tenantId, id);
  }

  async getById(tenantId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT
          bl.*,
          d.device_name,
          d.device_code,
          e.employee_number AS employee_code,
          e.display_name AS employee_name
        FROM hr_biometric_logs bl
        LEFT JOIN hr_biometric_devices d
          ON d.id = bl.biometric_device_id
        LEFT JOIN hr_employees e
          ON e.id = bl.employee_id
        WHERE bl.tenant_id = ?
          AND bl.id = ?
        `
      )
      .bind(tenantId, id)
      .first();
  }

  async delete(tenantId: string, id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_biometric_logs
        WHERE tenant_id = ?
          AND id = ?
        `
      )
      .bind(tenantId, id)
      .run();

    return { success: true };
  }

  private async findEmployeeMatch(
    biometricDeviceId: string | null,
    enrollmentId: string
  ): Promise<{ employee_biometric_id: string; employee_id: string } | null> {
    if (biometricDeviceId) {
      const deviceMatch = await this.db
        .prepare(
          `
          SELECT id AS employee_biometric_id, employee_id
          FROM hr_employee_biometrics
          WHERE biometric_device_id = ?
            AND enrollment_id = ?
            AND status = 'ACTIVE'
          LIMIT 1
          `
        )
        .bind(biometricDeviceId, enrollmentId)
        .first<{ employee_biometric_id: string; employee_id: string }>();

      if (deviceMatch) {
        return deviceMatch;
      }
    }

    const genericMatch = await this.db
      .prepare(
        `
        SELECT id AS employee_biometric_id, employee_id
        FROM hr_employee_biometrics
        WHERE enrollment_id = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `
      )
      .bind(enrollmentId)
      .first<{ employee_biometric_id: string; employee_id: string }>();

    return genericMatch || null;
  }
}