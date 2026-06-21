export class HRFinalSettlementsService {
  constructor(private db: D1Database) {}

  private calculateTotals(payload: any) {
    const earnedSalary = Number(payload.earned_salary || 0);
    const leaveEncashment = Number(payload.leave_encashment || 0);
    const bonusAmount = Number(payload.bonus_amount || 0);
    const gratuityAmount = Number(payload.gratuity_amount || 0);
    const otherEarnings = Number(payload.other_earnings || 0);

    const noticePayRecovery = Number(payload.notice_pay_recovery || 0);
    const assetRecovery = Number(payload.asset_recovery || 0);
    const loanRecovery = Number(payload.loan_recovery || 0);
    const otherDeductions = Number(payload.other_deductions || 0);

    const grossPayable =
      earnedSalary +
      leaveEncashment +
      bonusAmount +
      gratuityAmount +
      otherEarnings;

    const totalDeductions =
      noticePayRecovery +
      assetRecovery +
      loanRecovery +
      otherDeductions;

    const netPayable = grossPayable - totalDeductions;

    return {
      grossPayable,
      totalDeductions,
      netPayable,
    };
  }

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          fs.*,
          e.employee_number,
          e.display_name,
          ex.exit_type,
          ex.last_working_date
        FROM hr_final_settlements fs
        JOIN hr_employees e
          ON e.id = fs.employee_id
          AND e.association_id = fs.association_id
        JOIN hr_employee_exits ex
          ON ex.id = fs.employee_exit_id
          AND ex.association_id = fs.association_id
        WHERE fs.association_id = ?
        ORDER BY fs.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    return this.db
      .prepare(`
        SELECT
          fs.*,
          e.employee_number,
          e.display_name,
          ex.exit_type,
          ex.last_working_date
        FROM hr_final_settlements fs
        JOIN hr_employees e
          ON e.id = fs.employee_id
          AND e.association_id = fs.association_id
        JOIN hr_employee_exits ex
          ON ex.id = fs.employee_exit_id
          AND ex.association_id = fs.association_id
        WHERE fs.association_id = ?
        AND fs.id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();
  }

  async create(associationId: string, payload: any, actorId?: string | null) {
    const id = crypto.randomUUID();
    const totals = this.calculateTotals(payload);

    const countRow = await this.db
      .prepare(`
        SELECT COUNT(*) AS total
        FROM hr_final_settlements
        WHERE association_id = ?
      `)
      .bind(associationId)
      .first<any>();

    const settlementNumber =
      payload.settlement_number ||
      `FNF-${String(Number(countRow?.total || 0) + 1).padStart(4, "0")}`;

    await this.db
      .prepare(`
        INSERT INTO hr_final_settlements (
          id,
          association_id,
          employee_exit_id,
          employee_id,
          settlement_number,

          basic_pay,
          earned_salary,
          leave_encashment,
          bonus_amount,
          gratuity_amount,
          notice_pay_recovery,
          asset_recovery,
          loan_recovery,
          other_earnings,
          other_deductions,

          gross_payable,
          total_deductions,
          net_payable,

          status,
          prepared_by,
          prepared_at,
          remarks,

          created_at,
          updated_at
        )
        VALUES (
          ?,?,?,?,?, 
          ?,?,?,?,?,?,?,?,?, 
          ?,?,?, 
          ?,?,?,?,
          datetime('now'),
          datetime('now')
        )
      `)
      .bind(
        id,
        associationId,
        payload.employee_exit_id,
        payload.employee_id,
        settlementNumber,

        Number(payload.basic_pay || 0),
        Number(payload.earned_salary || 0),
        Number(payload.leave_encashment || 0),
        Number(payload.bonus_amount || 0),
        Number(payload.gratuity_amount || 0),
        Number(payload.notice_pay_recovery || 0),
        Number(payload.asset_recovery || 0),
        Number(payload.loan_recovery || 0),
        Number(payload.other_earnings || 0),
        Number(payload.other_deductions || 0),

        totals.grossPayable,
        totals.totalDeductions,
        totals.netPayable,

        payload.status || "DRAFT",
        actorId || null,
        new Date().toISOString(),
        payload.remarks || null
      )
      .run();

    return { id, settlement_number: settlementNumber };
  }

  async update(associationId: string, id: string, payload: any) {
    const totals = this.calculateTotals(payload);

    await this.db
      .prepare(`
        UPDATE hr_final_settlements
        SET
          employee_exit_id = ?,
          employee_id = ?,

          basic_pay = ?,
          earned_salary = ?,
          leave_encashment = ?,
          bonus_amount = ?,
          gratuity_amount = ?,
          notice_pay_recovery = ?,
          asset_recovery = ?,
          loan_recovery = ?,
          other_earnings = ?,
          other_deductions = ?,

          gross_payable = ?,
          total_deductions = ?,
          net_payable = ?,

          remarks = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.employee_exit_id,
        payload.employee_id,

        Number(payload.basic_pay || 0),
        Number(payload.earned_salary || 0),
        Number(payload.leave_encashment || 0),
        Number(payload.bonus_amount || 0),
        Number(payload.gratuity_amount || 0),
        Number(payload.notice_pay_recovery || 0),
        Number(payload.asset_recovery || 0),
        Number(payload.loan_recovery || 0),
        Number(payload.other_earnings || 0),
        Number(payload.other_deductions || 0),

        totals.grossPayable,
        totals.totalDeductions,
        totals.netPayable,

        payload.remarks || null,
        associationId,
        id
      )
      .run();

    return { id };
  }

  async changeStatus(
    associationId: string,
    id: string,
    status: string,
    actorId?: string | null
  ) {
    await this.db
      .prepare(`
        UPDATE hr_final_settlements
        SET
          status = ?,
          approved_by = CASE WHEN ? = 'APPROVED' THEN ? ELSE approved_by END,
          approved_at = CASE WHEN ? = 'APPROVED' THEN datetime('now') ELSE approved_at END,
          paid_at = CASE WHEN ? = 'PAID' THEN datetime('now') ELSE paid_at END,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        status,
        status,
        actorId || null,
        status,
        status,
        associationId,
        id
      )
      .run();

    return { id, status };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM hr_final_settlements
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }
}