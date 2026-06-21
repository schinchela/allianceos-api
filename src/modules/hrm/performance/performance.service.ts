export class PerformanceService {
  constructor(private db: D1Database) {}

  async getDashboard(associationId: string) {
    const cycles = await this.count("hr_performance_cycles", associationId);
    const kras = await this.count("hr_kras", associationId, "is_active = 1");
    const kpis = await this.count("hr_kpis", associationId, "is_active = 1");
    const goals = await this.count("hr_employee_goals", associationId);
    const selfAppraisals = await this.count("hr_self_appraisals", associationId);

    return {
      cycles,
      kras,
      kpis,
      goals,
      selfAppraisals,
    };
  }

  async listCycles(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM hr_performance_cycles
        WHERE association_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async createCycle(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_performance_cycles (
          id, association_id, cycle_name, cycle_code, cycle_type, description,
          start_date, end_date,
          self_appraisal_start_date, self_appraisal_end_date,
          manager_review_start_date, manager_review_end_date,
          hr_review_start_date, hr_review_end_date,
          status, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.cycle_name,
        body.cycle_code || null,
        body.cycle_type || "ANNUAL",
        body.description || null,
        body.start_date,
        body.end_date,
        body.self_appraisal_start_date || null,
        body.self_appraisal_end_date || null,
        body.manager_review_start_date || null,
        body.manager_review_end_date || null,
        body.hr_review_start_date || null,
        body.hr_review_end_date || null,
        body.status || "DRAFT"
      )
      .run();

    return { id };
  }

  async listKras(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT k.*, d.department_name
        FROM hr_kras k
        LEFT JOIN hr_departments d ON d.id = k.department_id
        WHERE k.association_id = ?
        ORDER BY k.kra_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async createKra(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_kras (
          id, association_id, kra_code, kra_name, description,
          department_id, default_weight, is_active, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.kra_code || null,
        body.kra_name,
        body.description || null,
        body.department_id || null,
        Number(body.default_weight || 0),
        body.is_active === false ? 0 : 1
      )
      .run();

    return { id };
  }

  async listKpis(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT kpi.*, kra.kra_name
        FROM hr_kpis kpi
        LEFT JOIN hr_kras kra ON kra.id = kpi.kra_id
        WHERE kpi.association_id = ?
        ORDER BY kra.kra_name ASC, kpi.kpi_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async createKpi(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_kpis (
          id, association_id, kra_id, kpi_code, kpi_name, description,
          target_type, measurement_unit, measurement_method,
          default_target, default_weight, is_active, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.kra_id,
        body.kpi_code || null,
        body.kpi_name,
        body.description || null,
        body.target_type || "NUMBER",
        body.measurement_unit || null,
        body.measurement_method || null,
        body.default_target ?? null,
        Number(body.default_weight || 0),
        body.is_active === false ? 0 : 1
      )
      .run();

    return { id };
  }

  async listEmployeeGoals(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT
          g.*,
          e.employee_number,
          e.display_name,
          c.cycle_name,
          kra.kra_name,
          kpi.kpi_name
        FROM hr_employee_goals g
        LEFT JOIN hr_employees e ON e.id = g.employee_id
        LEFT JOIN hr_performance_cycles c ON c.id = g.cycle_id
        LEFT JOIN hr_kras kra ON kra.id = g.kra_id
        LEFT JOIN hr_kpis kpi ON kpi.id = g.kpi_id
        WHERE g.association_id = ?
        ORDER BY g.created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async createEmployeeGoal(associationId: string, body: any) {
    const id = crypto.randomUUID();

    const target = Number(body.target_value || 0);
    const actual = Number(body.actual_value || 0);
    const achievement = target > 0 ? Math.round((actual / target) * 100) : 0;
    const weight = Number(body.weight || 0);
    const score = Math.round((achievement * weight) / 100);

    await this.db
      .prepare(
        `
        INSERT INTO hr_employee_goals (
          id, association_id, cycle_id, employee_id, kra_id, kpi_id,
          goal_title, goal_description, target_value, actual_value,
          achievement_percentage, weight, score, status,
          employee_comments, manager_comments, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.cycle_id,
        body.employee_id,
        body.kra_id || null,
        body.kpi_id || null,
        body.goal_title,
        body.goal_description || null,
        target,
        actual,
        achievement,
        weight,
        score,
        body.status || "DRAFT",
        body.employee_comments || null,
        body.manager_comments || null
      )
      .run();

    return { id };
  }

  async listSelfAppraisals(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT
          s.*,
          e.employee_number,
          e.display_name,
          c.cycle_name
        FROM hr_self_appraisals s
        LEFT JOIN hr_employees e ON e.id = s.employee_id
        LEFT JOIN hr_performance_cycles c ON c.id = s.cycle_id
        WHERE s.association_id = ?
        ORDER BY s.created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async createSelfAppraisal(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_self_appraisals (
          id, association_id, cycle_id, employee_id,
          achievements, challenges, training_needs, career_goals,
          employee_comments, status, submitted_at, created_at, updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        body.cycle_id,
        body.employee_id,
        body.achievements || null,
        body.challenges || null,
        body.training_needs || null,
        body.career_goals || null,
        body.employee_comments || null,
        body.status || "DRAFT",
        body.status === "SUBMITTED" ? new Date().toISOString() : null
      )
      .run();

    return { id };
  }

  private async count(table: string, associationId: string, extraWhere?: string) {
    const sql = `
      SELECT COUNT(*) AS count
      FROM ${table}
      WHERE association_id = ?
      ${extraWhere ? `AND ${extraWhere}` : ""}
    `;

    const row = await this.db.prepare(sql).bind(associationId).first<any>();
    return Number(row?.count || 0);
  }
}