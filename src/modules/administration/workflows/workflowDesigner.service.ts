export class WorkflowDesignerService {
  constructor(private db: D1Database) {}

  async list(associationId: string) {
    const result = await this.db
      .prepare(`
        SELECT
          wd.*,
          COUNT(ws.id) AS step_count
        FROM workflow_definitions wd
        LEFT JOIN workflow_steps ws
          ON ws.workflow_id = wd.id
          AND ws.association_id = wd.association_id
        WHERE wd.association_id = ?
        GROUP BY wd.id
        ORDER BY wd.created_at DESC
      `)
      .bind(associationId)
      .all();

    return result.results || [];
  }

  async getById(associationId: string, id: string) {
    const workflow = await this.db
      .prepare(`
        SELECT *
        FROM workflow_definitions
        WHERE association_id = ?
        AND id = ?
        LIMIT 1
      `)
      .bind(associationId, id)
      .first<any>();

    if (!workflow) {
      throw new Error("Workflow not found.");
    }

    const steps = await this.db
      .prepare(`
        SELECT *
        FROM workflow_steps
        WHERE association_id = ?
        AND workflow_id = ?
        ORDER BY step_number ASC
      `)
      .bind(associationId, id)
      .all();

    return {
      workflow,
      steps: steps.results || [],
    };
  }

  async create(associationId: string, payload: any) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(`
        INSERT INTO workflow_definitions (
          id,
          association_id,
          workflow_code,
          workflow_name,
          module_key,
          entity_type,
          description,
          is_active,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
      `)
      .bind(
        id,
        associationId,
        payload.workflow_code,
        payload.workflow_name,
        payload.module_key,
        payload.entity_type,
        payload.description || null,
        payload.is_active === 0 ? 0 : 1
      )
      .run();

    await this.replaceSteps(associationId, id, payload.steps || []);

    return { id };
  }

  async update(associationId: string, id: string, payload: any) {
    await this.db
      .prepare(`
        UPDATE workflow_definitions
        SET
          workflow_code = ?,
          workflow_name = ?,
          module_key = ?,
          entity_type = ?,
          description = ?,
          is_active = ?,
          updated_at = datetime('now')
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(
        payload.workflow_code,
        payload.workflow_name,
        payload.module_key,
        payload.entity_type,
        payload.description || null,
        payload.is_active === 0 ? 0 : 1,
        associationId,
        id
      )
      .run();

    await this.replaceSteps(associationId, id, payload.steps || []);

    return { id };
  }

  async delete(associationId: string, id: string) {
    await this.db
      .prepare(`
        DELETE FROM workflow_steps
        WHERE association_id = ?
        AND workflow_id = ?
      `)
      .bind(associationId, id)
      .run();

    await this.db
      .prepare(`
        DELETE FROM workflow_definitions
        WHERE association_id = ?
        AND id = ?
      `)
      .bind(associationId, id)
      .run();

    return true;
  }

  private async replaceSteps(
    associationId: string,
    workflowId: string,
    steps: any[]
  ) {
    await this.db
      .prepare(`
        DELETE FROM workflow_steps
        WHERE association_id = ?
        AND workflow_id = ?
      `)
      .bind(associationId, workflowId)
      .run();

    for (let index = 0; index < steps.length; index++) {
      const step = steps[index];

      await this.db
        .prepare(`
          INSERT INTO workflow_steps (
            id,
            association_id,
            workflow_id,
            step_number,
            step_name,
            approver_type,
            approver_role,
            approver_user_id,
            is_mandatory,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))
        `)
        .bind(
          crypto.randomUUID(),
          associationId,
          workflowId,
          Number(step.step_number || index + 1),
          step.step_name,
          step.approver_type || "ROLE",
          step.approver_role || null,
          step.approver_user_id || null,
          step.is_mandatory === 0 ? 0 : 1
        )
        .run();
    }
  }
}