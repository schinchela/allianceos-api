type ProcessResult = {
  processed: number;
  skipped: number;
  errors: number;
};

type ReadyBiometricLog = {
  id: string;
  tenant_id: string;
  biometric_device_id: string | null;
  employee_id: string;
  enrollment_id: string;
  punch_time: string;
  punch_direction: string;
  device_name: string | null;
};

type AttendanceRecord = {
  id: string;
  check_in_time: string | null;
  check_out_time: string | null;
};

function nowIso(): string {
  return new Date().toISOString();
}

function getAttendanceDate(punchTime: string): string {
  return new Date(punchTime).toISOString().slice(0, 10);
}

function calculateWorkingHours(checkIn?: string | null, checkOut?: string | null): number | null {
  if (!checkIn || !checkOut) return null;

  const start = new Date(checkIn).getTime();
  const end = new Date(checkOut).getTime();

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return null;
  }

  return Math.round(((end - start) / (1000 * 60 * 60)) * 100) / 100;
}

export class BiometricAttendanceProcessorService {
  constructor(private readonly db: D1Database) {}

  async processPendingLogs(tenantId: string): Promise<ProcessResult> {
    const logsResult = await this.db
      .prepare(
        `
        SELECT
          bl.id,
          bl.tenant_id,
          bl.biometric_device_id,
          bl.employee_id,
          bl.enrollment_id,
          bl.punch_time,
          bl.punch_direction,
          d.device_name
        FROM hr_biometric_logs bl
        LEFT JOIN hr_biometric_devices d
          ON d.id = bl.biometric_device_id
        WHERE bl.tenant_id = ?
          AND bl.employee_id IS NOT NULL
          AND bl.processing_status IN ('MATCHED', 'PENDING')
          AND bl.attendance_record_id IS NULL
        ORDER BY bl.punch_time ASC
        `
      )
      .bind(tenantId)
      .all<ReadyBiometricLog>();

    const logs = logsResult.results || [];

    let processed = 0;
    let skipped = 0;
    let errors = 0;

    for (const log of logs) {
      try {
        const attendanceDate = getAttendanceDate(log.punch_time);

        const attendanceRecord = await this.findOrCreateAttendanceRecord(
          tenantId,
          log,
          attendanceDate
        );

        await this.applyPunchToAttendance(attendanceRecord, log);

        await this.markLogProcessed(tenantId, log.id, attendanceRecord.id);

        processed += 1;
      } catch (error: any) {
        errors += 1;

        await this.markLogError(
          tenantId,
          log.id,
          error.message || "Failed to process biometric log."
        );
      }
    }

    return {
      processed,
      skipped,
      errors,
    };
  }

  private async findOrCreateAttendanceRecord(
    tenantId: string,
    log: ReadyBiometricLog,
    attendanceDate: string
  ): Promise<AttendanceRecord> {
    const existing = await this.db
      .prepare(
        `
        SELECT id, check_in_time, check_out_time
        FROM hr_attendance_records
        WHERE association_id = ?
          AND employee_id = ?
          AND attendance_date = ?
        LIMIT 1
        `
      )
      .bind(tenantId, log.employee_id, attendanceDate)
      .first<AttendanceRecord>();

    if (existing) {
      return existing;
    }

    const id = `att_${crypto.randomUUID()}`;
    const timestamp = nowIso();

    await this.db
      .prepare(
        `
        INSERT INTO hr_attendance_records (
          id,
          association_id,
          employee_id,
          attendance_date,
          status,
          check_in_time,
          check_out_time,
          source,
          device_id,
          device_name,
          remarks,
          external_log_id,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        tenantId,
        log.employee_id,
        attendanceDate,
        "PRESENT",
        null,
        null,
        "BIOMETRIC",
        log.biometric_device_id || null,
        log.device_name || null,
        "Created from biometric raw log.",
        log.id,
        timestamp,
        timestamp
      )
      .run();

    const created = await this.db
      .prepare(
        `
        SELECT id, check_in_time, check_out_time
        FROM hr_attendance_records
        WHERE id = ?
        LIMIT 1
        `
      )
      .bind(id)
      .first<AttendanceRecord>();

    if (!created) {
      throw new Error("Attendance record could not be created.");
    }

    return created;
  }

  private async applyPunchToAttendance(
    attendance: AttendanceRecord,
    log: ReadyBiometricLog
  ): Promise<void> {
    const punchTime = log.punch_time;
    const direction = log.punch_direction || "UNKNOWN";

    let checkIn = attendance.check_in_time;
    let checkOut = attendance.check_out_time;

    if (direction === "IN") {
      if (!checkIn || new Date(punchTime) < new Date(checkIn)) {
        checkIn = punchTime;
      }
    } else if (direction === "OUT") {
      if (!checkOut || new Date(punchTime) > new Date(checkOut)) {
        checkOut = punchTime;
      }
    } else {
      if (!checkIn) {
        checkIn = punchTime;
      } else if (!checkOut || new Date(punchTime) > new Date(checkOut)) {
        checkOut = punchTime;
      }
    }

    const workingHours = calculateWorkingHours(checkIn, checkOut);

    await this.db
      .prepare(
        `
        UPDATE hr_attendance_records
        SET
          check_in_time = ?,
          check_out_time = ?,
          working_hours = ?,
          source = 'BIOMETRIC',
          updated_at = ?
        WHERE id = ?
        `
      )
      .bind(checkIn, checkOut, workingHours, nowIso(), attendance.id)
      .run();
  }

  private async markLogProcessed(
    tenantId: string,
    logId: string,
    attendanceRecordId: string
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE hr_biometric_logs
        SET
          processing_status = 'PROCESSED',
          processing_message = 'Biometric log processed into attendance.',
          attendance_record_id = ?,
          updated_at = ?
        WHERE tenant_id = ?
          AND id = ?
        `
      )
      .bind(attendanceRecordId, nowIso(), tenantId, logId)
      .run();
  }

  private async markLogError(
    tenantId: string,
    logId: string,
    message: string
  ): Promise<void> {
    await this.db
      .prepare(
        `
        UPDATE hr_biometric_logs
        SET
          processing_status = 'ERROR',
          processing_message = ?,
          updated_at = ?
        WHERE tenant_id = ?
          AND id = ?
        `
      )
      .bind(message, nowIso(), tenantId, logId)
      .run();
  }
}