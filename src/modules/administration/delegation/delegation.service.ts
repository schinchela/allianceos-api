export class DelegationService {
  constructor(private db: D1Database) {}

  async listPolicies(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT
          p.*,
          COUNT(s.id) AS step_count
        FROM approval_policies p
        LEFT JOIN approval_policy_steps s
          ON s.policy_id = p.id
          AND s.association_id = p.association_id
          AND s.is_active = 1
        WHERE p.association_id = ?
        GROUP BY p.id
        ORDER BY p.priority ASC, p.policy_name ASC
        `
      )
      .bind(associationId)
      .all();
  }

  async getPolicy(associationId: string, id: string) {
    const policy = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_policies
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(id, associationId)
      .first();

    const steps = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_policy_steps
        WHERE policy_id = ?
          AND association_id = ?
        ORDER BY step_number ASC
        `
      )
      .bind(id, associationId)
      .all();

    return {
      policy,
      steps: steps.results || [],
    };
  }

  async createPolicy(associationId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO approval_policies (
          id,
          association_id,
          policy_code,
          policy_name,
          description,
          module_key,
          entity_type,
          priority,
          is_active,
          condition_json,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        String(body.policy_code || "").trim().toUpperCase(),
        body.policy_name,
        body.description || null,
        String(body.module_key || "").trim().toUpperCase(),
        String(body.entity_type || "").trim().toUpperCase(),
        Number(body.priority ?? 1),
        Number(body.is_active ?? 1),
        body.condition_json || null
      )
      .run();

    return { id };
  }

  async updatePolicy(associationId: string, id: string, body: any) {
    await this.db
      .prepare(
        `
        UPDATE approval_policies
        SET policy_code = ?,
            policy_name = ?,
            description = ?,
            module_key = ?,
            entity_type = ?,
            priority = ?,
            is_active = ?,
            condition_json = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        String(body.policy_code || "").trim().toUpperCase(),
        body.policy_name,
        body.description || null,
        String(body.module_key || "").trim().toUpperCase(),
        String(body.entity_type || "").trim().toUpperCase(),
        Number(body.priority ?? 1),
        Number(body.is_active ?? 1),
        body.condition_json || null,
        id,
        associationId
      )
      .run();

    return { id };
  }

  async deletePolicy(associationId: string, id: string) {
    await this.db
      .prepare(
        `
        DELETE FROM approval_policy_steps
        WHERE policy_id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    await this.db
      .prepare(
        `
        DELETE FROM approval_policies
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(id, associationId)
      .run();

    return { id };
  }

  async addStep(associationId: string, policyId: string, body: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO approval_policy_steps (
          id,
          association_id,
          policy_id,
          step_number,
          step_name,
          authority_type,
          authority_ref,
          approval_mode,
          required_count,
          is_mandatory,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        id,
        associationId,
        policyId,
        Number(body.step_number ?? 1),
        body.step_name,
        body.authority_type || "ROLE",
        body.authority_ref,
        body.approval_mode || "SINGLE",
        Number(body.required_count ?? 1),
        Number(body.is_mandatory ?? 1),
        Number(body.is_active ?? 1)
      )
      .run();

    return { id };
  }

  async updateStep(
    associationId: string,
    policyId: string,
    stepId: string,
    body: any
  ) {
    await this.db
      .prepare(
        `
        UPDATE approval_policy_steps
        SET step_number = ?,
            step_name = ?,
            authority_type = ?,
            authority_ref = ?,
            approval_mode = ?,
            required_count = ?,
            is_mandatory = ?,
            is_active = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND policy_id = ?
          AND association_id = ?
        `
      )
      .bind(
        Number(body.step_number ?? 1),
        body.step_name,
        body.authority_type || "ROLE",
        body.authority_ref,
        body.approval_mode || "SINGLE",
        Number(body.required_count ?? 1),
        Number(body.is_mandatory ?? 1),
        Number(body.is_active ?? 1),
        stepId,
        policyId,
        associationId
      )
      .run();

    return { id: stepId };
  }

  async deleteStep(associationId: string, policyId: string, stepId: string) {
    await this.db
      .prepare(
        `
        DELETE FROM approval_policy_steps
        WHERE id = ?
          AND policy_id = ?
          AND association_id = ?
        `
      )
      .bind(stepId, policyId, associationId)
      .run();

    return { id: stepId };
  }
}