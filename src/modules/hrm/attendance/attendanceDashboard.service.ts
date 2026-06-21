function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function numberOrZero(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) ? n : 0;
}

export class AttendanceDashboardService {
  constructor(private readonly db: D1Database) {}

  async getSummary(associationId: string, date?: string) {
    const attendanceDate = date || todayIsoDate();

    const totalEmployeesRow = await this.db
      .prepare(
        `
        SELECT COUNT(*) AS count
        FROM hr_employees
        WHERE association_id = ?
          AND status = 'ACTIVE'
        `
      )
      .bind(associationId)
      .first<{ count: number }>();

    const attendanceSummary = await this.db
      .prepare(
        `
        SELECT
          SUM(CASE WHEN status = 'PRESENT' THEN 1 ELSE 0 END) AS present_count,
          SUM(CASE WHEN status = 'ABSENT' THEN 1 ELSE 0 END) AS absent_count,
          SUM(CASE WHEN status = 'HALF_DAY' THEN 1 ELSE 0 END) AS half_day_count,
          SUM(CASE WHEN source = 'BIOMETRIC' THEN 1 ELSE 0 END) AS biometric_count,
          SUM(CASE WHEN source = 'MANUAL' THEN 1 ELSE 0 END) AS manual_count,
          SUM(CASE WHEN late_minutes > 0 THEN 1 ELSE 0 END) AS late_count,
          SUM(COALESCE(working_hours, 0)) AS total_working_hours
        FROM hr_attendance_records
        WHERE association_id = ?
          AND attendance_date = ?
        `
      )
      .bind(associationId, attendanceDate)
      .first<any>();

    const leaveSummary = await this.db
      .prepare(
        `
        SELECT COUNT(*) AS count
        FROM hr_leave_requests
        WHERE association_id = ?
          AND status = 'APPROVED'
          AND ? BETWEEN start_date AND end_date
        `
      )
      .bind(associationId, attendanceDate)
      .first<{ count: number }>();

    const correctionSummary = await this.db
      .prepare(
        `
        SELECT
          SUM(CASE WHEN status = 'PENDING' THEN 1 ELSE 0 END) AS pending_count,
          SUM(CASE WHEN status = 'APPROVED' THEN 1 ELSE 0 END) AS approved_count,
          SUM(CASE WHEN status = 'REJECTED' THEN 1 ELSE 0 END) AS rejected_count
        FROM hr_attendance_corrections
        WHERE association_id = ?
        `
      )
      .bind(associationId)
      .first<any>();

    const recentAttendanceResult = await this.db
      .prepare(
        `
        SELECT
          ar.*,
          e.employee_number,
          e.display_name AS employee_name
        FROM hr_attendance_records ar
        JOIN hr_employees e
          ON e.id = ar.employee_id
        WHERE ar.association_id = ?
          AND ar.attendance_date = ?
        ORDER BY ar.check_in_time ASC, e.display_name ASC
        LIMIT 20
        `
      )
      .bind(associationId, attendanceDate)
      .all();

    const totalEmployees = numberOrZero(totalEmployeesRow?.count);
    const presentToday = numberOrZero(attendanceSummary?.present_count);
    const halfDayToday = numberOrZero(attendanceSummary?.half_day_count);
    const onLeaveToday = numberOrZero(leaveSummary?.count);

    const absentToday = Math.max(
      0,
      totalEmployees - presentToday - halfDayToday - onLeaveToday
    );

    const attendancePercentage =
      totalEmployees > 0
        ? Math.round(((presentToday + halfDayToday * 0.5) / totalEmployees) * 100)
        : 0;

    return {
      date: attendanceDate,
      totalEmployees,
      presentToday,
      absentToday,
      onLeaveToday,
      halfDayToday,
      lateArrivals: numberOrZero(attendanceSummary?.late_count),
      attendancePercentage,
      biometricRecords: numberOrZero(attendanceSummary?.biometric_count),
      manualRecords: numberOrZero(attendanceSummary?.manual_count),
      totalWorkingHours: numberOrZero(attendanceSummary?.total_working_hours),
      pendingCorrections: numberOrZero(correctionSummary?.pending_count),
      approvedCorrections: numberOrZero(correctionSummary?.approved_count),
      rejectedCorrections: numberOrZero(correctionSummary?.rejected_count),
      recentAttendance: recentAttendanceResult.results || [],
    };
  }
}