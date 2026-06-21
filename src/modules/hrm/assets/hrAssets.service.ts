export class HRAssetsService {
  constructor(private db: D1Database) {}

  async getAssets(associationId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT
          a.*,
          e.first_name || ' ' || e.last_name AS assigned_employee_name,
          aa.employee_id AS assigned_employee_id,
          aa.id AS active_assignment_id,
          CASE
            WHEN aa.id IS NOT NULL THEN 'ASSIGNED'
            WHEN a.condition_status = 'LOST' THEN 'LOST'
            WHEN a.condition_status = 'DAMAGED' THEN 'DAMAGED'
            WHEN a.is_active = 0 THEN 'DISPOSED'
            ELSE 'AVAILABLE'
          END AS status
        FROM hr_assets a
        LEFT JOIN hr_asset_assignments aa
          ON aa.asset_id = a.id
          AND aa.association_id = a.association_id
          AND aa.status = 'ACTIVE'
        LEFT JOIN hr_employees e
          ON e.id = aa.employee_id
          AND e.association_id = aa.association_id
        WHERE a.association_id = ?
        ORDER BY a.asset_name
        `
      )
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getAsset(id: string, associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          a.*,
          CASE
            WHEN a.condition_status = 'LOST' THEN 'LOST'
            WHEN a.condition_status = 'DAMAGED' THEN 'DAMAGED'
            WHEN a.is_active = 0 THEN 'DISPOSED'
            ELSE 'AVAILABLE'
          END AS status
        FROM hr_assets a
        WHERE a.id = ?
        AND a.association_id = ?
        `
      )
      .bind(id, associationId)
      .first();
  }

  async getAssignments(associationId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT
          aa.*,
          a.asset_code,
          a.asset_name,
          a.asset_type,
          e.first_name || ' ' || e.last_name AS employee_name
        FROM hr_asset_assignments aa
        JOIN hr_assets a
          ON a.id = aa.asset_id
          AND a.association_id = aa.association_id
        JOIN hr_employees e
          ON e.id = aa.employee_id
          AND e.association_id = aa.association_id
        WHERE aa.association_id = ?
        ORDER BY aa.created_at DESC
        `
      )
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getEmployeeAssignments(associationId: string, employeeId: string) {
    const result = await this.db
      .prepare(
        `
        SELECT
          aa.*,
          a.asset_code,
          a.asset_name,
          a.asset_type,
          a.serial_number,
          a.brand,
          a.model
        FROM hr_asset_assignments aa
        JOIN hr_assets a
          ON a.id = aa.asset_id
          AND a.association_id = aa.association_id
        WHERE aa.association_id = ?
        AND aa.employee_id = ?
        ORDER BY aa.assigned_date DESC
        `
      )
      .bind(associationId, employeeId)
      .all();

    return result.results || [];
  }

  async createAsset(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_assets (
          id,
          association_id,
          asset_code,
          asset_name,
          asset_type,
          brand,
          model,
          serial_number,
          purchase_date,
          purchase_cost,
          warranty_expiry_date,
          condition_status,
          ownership_status,
          location,
          notes,
          is_active,
          created_at,
          updated_at
        )
        VALUES (
          ?,?,
          ?,?,?,
          ?,?,?,
          ?,?,
          ?,
          ?,?,
          ?,?,
          1,
          datetime('now'),
          datetime('now')
        )
        `
      )
      .bind(
        id,
        associationId,
        payload.asset_code,
        payload.asset_name,
        payload.asset_type,
        payload.brand || payload.manufacturer || null,
        payload.model || payload.model_number || null,
        payload.serial_number || null,
        payload.purchase_date || null,
        payload.purchase_cost || payload.purchase_value || null,
        payload.warranty_expiry_date || null,
        payload.condition_status || "GOOD",
        payload.ownership_status || "OWNED",
        payload.location || null,
        payload.notes || null
      )
      .run();

    return { id };
  }

  async updateAsset(id: string, associationId: string, payload: any) {
    await this.db
      .prepare(
        `
        UPDATE hr_assets
        SET
          asset_code = ?,
          asset_name = ?,
          asset_type = ?,
          brand = ?,
          model = ?,
          serial_number = ?,
          purchase_date = ?,
          purchase_cost = ?,
          warranty_expiry_date = ?,
          condition_status = ?,
          ownership_status = ?,
          location = ?,
          notes = ?,
          is_active = ?,
          updated_at = datetime('now')
        WHERE id = ?
        AND association_id = ?
        `
      )
      .bind(
        payload.asset_code,
        payload.asset_name,
        payload.asset_type,
        payload.brand || payload.manufacturer || null,
        payload.model || payload.model_number || null,
        payload.serial_number || null,
        payload.purchase_date || null,
        payload.purchase_cost || payload.purchase_value || null,
        payload.warranty_expiry_date || null,
        payload.condition_status || "GOOD",
        payload.ownership_status || "OWNED",
        payload.is_active === 0 ? 0 : 1,
        payload.location || null,
        payload.notes || null,
        id,
        associationId
      )
      .run();

    return true;
  }

  async deleteAsset(id: string, associationId: string) {
    await this.db
      .prepare(
        `
        UPDATE hr_assets
        SET is_active = 0,
            updated_at = datetime('now')
        WHERE id = ?
        AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return true;
  }

  async assignAsset(
    associationId: string,
    payload: {
      asset_id: string;
      employee_id: string;
      assigned_date?: string;
      remarks?: string;
    }
  ) {
    const existing = await this.db
      .prepare(
        `
        SELECT id
        FROM hr_asset_assignments
        WHERE association_id = ?
        AND asset_id = ?
        AND status = 'ACTIVE'
        LIMIT 1
        `
      )
      .bind(associationId, payload.asset_id)
      .first<any>();

    if (existing) {
      throw new Error("Asset is already assigned.");
    }

    const asset = await this.db
      .prepare(
        `
        SELECT id, condition_status, is_active
        FROM hr_assets
        WHERE id = ?
        AND association_id = ?
        LIMIT 1
        `
      )
      .bind(payload.asset_id, associationId)
      .first<any>();

    if (!asset || asset.is_active === 0) {
      throw new Error("Asset is not available.");
    }

    if (asset.condition_status === "LOST" || asset.condition_status === "DAMAGED") {
      throw new Error("Lost or damaged asset cannot be assigned.");
    }

    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO hr_asset_assignments (
          id,
          association_id,
          asset_id,
          employee_id,
          assigned_date,
          status,
          remarks,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, 'ACTIVE', ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        payload.asset_id,
        payload.employee_id,
        payload.assigned_date || new Date().toISOString().slice(0, 10),
        payload.remarks || null
      )
      .run();

    return { id };
  }

  async closeAssignment(
    associationId: string,
    assignmentId: string,
    status: "RETURNED" | "LOST" | "DAMAGED",
    remarks?: string
  ) {
    const assignment = await this.db
      .prepare(
        `
        SELECT *
        FROM hr_asset_assignments
        WHERE id = ?
        AND association_id = ?
        LIMIT 1
        `
      )
      .bind(assignmentId, associationId)
      .first<any>();

    if (!assignment) {
      throw new Error("Assignment not found.");
    }

    await this.db
      .prepare(
        `
        UPDATE hr_asset_assignments
        SET
          status = ?,
          returned_date = ?,
          remarks = ?,
          updated_at = datetime('now')
        WHERE id = ?
        AND association_id = ?
        `
      )
      .bind(
        status,
        new Date().toISOString().slice(0, 10),
        remarks || assignment.remarks || null,
        assignmentId,
        associationId
      )
      .run();

    if (status === "LOST" || status === "DAMAGED") {
      await this.db
        .prepare(
          `
          UPDATE hr_assets
          SET condition_status = ?,
              updated_at = datetime('now')
          WHERE id = ?
          AND association_id = ?
          `
        )
        .bind(status, assignment.asset_id, associationId)
        .run();
    }

    return true;
  }
}