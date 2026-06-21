export type EmployeeBiometricStatus = "ACTIVE" | "INACTIVE";

export type EmployeeBiometricInput = {
  employeeId: string;
  biometricDeviceId?: string | null;
  enrollmentId: string;
  cardNumber?: string | null;
  fingerprintEnabled: boolean;
  faceEnabled: boolean;
  cardEnabled: boolean;
  status: EmployeeBiometricStatus;
};

export class EmployeeBiometricsService {
  constructor(private readonly db: D1Database) {}

  async list() {
    return await this.db
      .prepare(
        `
        SELECT
          eb.*,
          e.employee_number AS employee_code,
          e.first_name,
          e.last_name,
          e.display_name,
          d.device_name,
          d.device_code
        FROM hr_employee_biometrics eb
        JOIN hr_employees e ON e.id = eb.employee_id
        LEFT JOIN hr_biometric_devices d ON d.id = eb.biometric_device_id
        ORDER BY e.display_name ASC
        `
      )
      .all();
  }

  async getById(id: string) {
    return await this.db
      .prepare(
        `
        SELECT
          eb.*,
          e.employee_number AS employee_code,
          e.first_name,
          e.last_name,
          e.display_name,
          d.device_name,
          d.device_code
        FROM hr_employee_biometrics eb
        JOIN hr_employees e ON e.id = eb.employee_id
        LEFT JOIN hr_biometric_devices d ON d.id = eb.biometric_device_id
        WHERE eb.id = ?
        `
      )
      .bind(id)
      .first();
  }

  async create(input: EmployeeBiometricInput) {
    const id = `emp_bio_${crypto.randomUUID()}`;

    await this.db
      .prepare(
        `
        INSERT INTO hr_employee_biometrics (
          id,
          employee_id,
          biometric_device_id,
          enrollment_id,
          card_number,
          fingerprint_enabled,
          face_enabled,
          card_enabled,
          status
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        input.employeeId,
        input.biometricDeviceId || null,
        input.enrollmentId,
        input.cardNumber || null,
        input.fingerprintEnabled ? 1 : 0,
        input.faceEnabled ? 1 : 0,
        input.cardEnabled ? 1 : 0,
        input.status || "ACTIVE"
      )
      .run();

    return await this.getById(id);
  }

  async update(id: string, input: EmployeeBiometricInput) {
    await this.db
      .prepare(
        `
        UPDATE hr_employee_biometrics
        SET
          employee_id = ?,
          biometric_device_id = ?,
          enrollment_id = ?,
          card_number = ?,
          fingerprint_enabled = ?,
          face_enabled = ?,
          card_enabled = ?,
          status = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(
        input.employeeId,
        input.biometricDeviceId || null,
        input.enrollmentId,
        input.cardNumber || null,
        input.fingerprintEnabled ? 1 : 0,
        input.faceEnabled ? 1 : 0,
        input.cardEnabled ? 1 : 0,
        input.status || "ACTIVE",
        id
      )
      .run();

    return await this.getById(id);
  }

  async delete(id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM hr_employee_biometrics
        WHERE id = ?
        `
      )
      .bind(id)
      .run();

    return { success: true };
  }
}