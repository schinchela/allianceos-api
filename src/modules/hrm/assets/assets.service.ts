export type AssetInput = {
  assetCode: string;
  assetName: string;
  assetType: string;
  brand?: string | null;
  model?: string | null;
  serialNumber?: string | null;
  purchaseDate?: string | null;
  purchaseCost?: number | null;
  warrantyExpiryDate?: string | null;
  conditionStatus?: string;
  ownershipStatus?: string;
  location?: string | null;
  notes?: string | null;
  isActive?: boolean;
};

function nowIso(): string {
  return new Date().toISOString();
}

function text(value: unknown): string {
  return String(value ?? "").trim();
}

function nullableText(value: unknown): string | null {
  const valueText = text(value);
  return valueText ? valueText : null;
}

function numberOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function boolToInt(value: unknown): number {
  if (value === false || value === 0 || value === "0") return 0;
  return 1;
}

function validateInput(input: AssetInput): void {
  if (!text(input.assetCode)) {
    throw new Error("Asset code is required.");
  }

  if (!text(input.assetName)) {
    throw new Error("Asset name is required.");
  }

  if (!text(input.assetType)) {
    throw new Error("Asset type is required.");
  }
}

export class AssetsService {
  constructor(private readonly db: D1Database) {}

  async list(associationId: string) {
    return await this.db
      .prepare(
        `
        SELECT
          a.*,
          ea.employee_id AS assigned_employee_id,
          e.display_name AS assigned_employee_name,
          e.employee_number AS assigned_employee_number,
          ea.assignment_status
        FROM hr_assets a
        LEFT JOIN hr_employee_assets ea
          ON ea.asset_id = a.id
          AND ea.association_id = a.association_id
          AND ea.assignment_status = 'ASSIGNED'
        LEFT JOIN hr_employees e
          ON e.id = ea.employee_id
        WHERE a.association_id = ?
        ORDER BY a.created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async getById(associationId: string, id: string) {
    return await this.db
      .prepare(
        `
        SELECT *
        FROM hr_assets
        WHERE association_id = ?
          AND id = ?
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();
  }

  async create(associationId: string, input: AssetInput) {
    validateInput(input);

    const id = `asset_${crypto.randomUUID()}`;
    const timestamp = nowIso();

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
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        associationId,
        text(input.assetCode).toUpperCase(),
        text(input.assetName),
        text(input.assetType),
        nullableText(input.brand),
        nullableText(input.model),
        nullableText(input.serialNumber),
        nullableText(input.purchaseDate),
        numberOrNull(input.purchaseCost),
        nullableText(input.warrantyExpiryDate),
        input.conditionStatus || "GOOD",
        input.ownershipStatus || "OWNED",
        nullableText(input.location),
        nullableText(input.notes),
        boolToInt(input.isActive),
        timestamp,
        timestamp
      )
      .run();

    return await this.getById(associationId, id);
  }

  async update(associationId: string, id: string, input: AssetInput) {
    validateInput(input);

    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Asset not found.");
    }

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
          updated_at = ?
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(
        text(input.assetCode).toUpperCase(),
        text(input.assetName),
        text(input.assetType),
        nullableText(input.brand),
        nullableText(input.model),
        nullableText(input.serialNumber),
        nullableText(input.purchaseDate),
        numberOrNull(input.purchaseCost),
        nullableText(input.warrantyExpiryDate),
        input.conditionStatus || "GOOD",
        input.ownershipStatus || "OWNED",
        nullableText(input.location),
        nullableText(input.notes),
        boolToInt(input.isActive),
        nowIso(),
        associationId,
        id
      )
      .run();

    return await this.getById(associationId, id);
  }

  async delete(associationId: string, id: string) {
    const existing = await this.getById(associationId, id);

    if (!existing) {
      throw new Error("Asset not found.");
    }

    const assigned = await this.db
      .prepare(
        `
        SELECT id
        FROM hr_employee_assets
        WHERE association_id = ?
          AND asset_id = ?
          AND assignment_status = 'ASSIGNED'
        LIMIT 1
        `
      )
      .bind(associationId, id)
      .first();

    if (assigned) {
      throw new Error("Assigned assets cannot be deleted. Return the asset first.");
    }

    await this.db
      .prepare(
        `
        DELETE FROM hr_assets
        WHERE association_id = ?
          AND id = ?
        `
      )
      .bind(associationId, id)
      .run();

    return { success: true };
  }
}