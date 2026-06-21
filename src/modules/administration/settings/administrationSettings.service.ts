export class AdministrationSettingsService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM administration_settings_options
        WHERE association_id = ?
        ORDER BY setting_group ASC, sort_order ASC, option_label ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async listByGroup(associationId: string, group: string) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM administration_settings_options
        WHERE association_id = ?
          AND setting_group = ?
          AND is_active = 1
        ORDER BY sort_order ASC, option_label ASC
        `
      )
      .bind(associationId, group)
      .all();
  }

  async create(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO administration_settings_options (
          id,
          association_id,
          setting_group,
          option_key,
          option_label,
          sort_order,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        String(body.setting_group || "").trim().toUpperCase(),
        String(body.option_key || "").trim().toUpperCase(),
        String(body.option_label || "").trim(),
        Number(body.sort_order ?? 0),
        Number(body.is_active ?? 1)
      )
      .run();

    return { id };
  }

  async update(associationId: string, id: string, body: any) {
    await this.db
      .prepare(
        `
        UPDATE administration_settings_options
        SET setting_group = ?,
            option_key = ?,
            option_label = ?,
            sort_order = ?,
            is_active = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        String(body.setting_group || "").trim().toUpperCase(),
        String(body.option_key || "").trim().toUpperCase(),
        String(body.option_label || "").trim(),
        Number(body.sort_order ?? 0),
        Number(body.is_active ?? 1),
        id,
        associationId
      )
      .run();

    return { id };
  }

  async remove(associationId: string, id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM administration_settings_options
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return { id };
  }
}