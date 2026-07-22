export interface ApprovalEngineDatabase {
  prepare(query: string): D1PreparedStatement;
}

export class ApprovalEngineService {
  constructor(
    private readonly db: ApprovalEngineDatabase,
  ) {}

  async listRequests(associationId: string) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_requests
        WHERE association_id = ?
        ORDER BY created_at DESC
        `
      )
      .bind(associationId)
      .all();
  }

  async getRequest(associationId: string, id: string) {
    const request = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_requests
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
        FROM approval_engine_steps
        WHERE approval_request_id = ?
          AND association_id = ?
        ORDER BY step_number ASC
        `
      )
      .bind(id, associationId)
      .all();

    const history = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_history
        WHERE approval_request_id = ?
          AND association_id = ?
        ORDER BY action_at DESC
        `
      )
      .bind(id, associationId)
      .all();

    return {
      request,
      steps: steps.results || [],
      history: history.results || [],
    };
  }

  async createRequestFromPolicy(associationId: string, body: any) {
    const moduleKey = String(body.module_key || "").trim().toUpperCase();
    const entityType = String(body.entity_type || "").trim().toUpperCase();

    const policy = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_policies
        WHERE association_id = ?
          AND module_key = ?
          AND entity_type = ?
          AND is_active = 1
          AND (
            ? IS NULL
            OR policy_code = ?
          )
        ORDER BY priority ASC
        LIMIT 1
        `
      )
      .bind(
        associationId,
        moduleKey,
        entityType,
        body.policy_code || null,
        body.policy_code || null
      )
      .first<any>();

    if (!policy) {
      throw new Error(
        body.policy_code
          ? `No active approval policy found for ${moduleKey}/${entityType} with code ${body.policy_code}.`
          : "No active approval policy found for this module/entity."
      );
    }

    const policySteps = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_policy_steps
        WHERE association_id = ?
          AND policy_id = ?
          AND is_active = 1
        ORDER BY step_number ASC
        `
      )
      .bind(associationId, policy.id)
      .all<any>();

    if (!policySteps.results || policySteps.results.length === 0) {
      throw new Error("Approval policy has no active steps.");
    }

    const requestId = crypto.randomUUID();
    const now = new Date().toISOString();

    await this.db
      .prepare(
        `
        INSERT INTO approval_engine_requests (
          id,
          association_id,
          policy_id,
          policy_code,
          module_key,
          entity_type,
          entity_id,
          title,
          description,
          requested_by,
          requested_at,
          status,
          current_step_number,
          priority,
          source_payload_json,
          created_at,
          updated_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', 1, ?, ?, datetime('now'), datetime('now'))
        `
      )
      .bind(
        requestId,
        associationId,
        policy.id,
        policy.policy_code,
        policy.module_key,
        policy.entity_type,
        body.entity_id,
        body.title,
        body.description || null,
        body.requested_by || null,
        now,
        body.priority || "NORMAL",
        body.source_payload_json || null
      )
      .run();

    for (const step of policySteps.results) {
      await this.db
        .prepare(
          `
          INSERT INTO approval_engine_steps (
            id,
            association_id,
            approval_request_id,
            policy_step_id,
            step_number,
            step_name,
            authority_type,
            authority_ref,
            approval_mode,
            required_count,
            status,
            created_at,
            updated_at
          )
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', datetime('now'), datetime('now'))
          `
        )
        .bind(
          crypto.randomUUID(),
          associationId,
          requestId,
          step.id,
          step.step_number,
          step.step_name,
          step.authority_type,
          step.authority_ref,
          step.approval_mode,
          Number(step.required_count || 1)
        )
        .run();
    }

    await this.logHistory(associationId, requestId, null, {
      action: "CREATED",
      action_by: body.requested_by || null,
      remarks: "Approval request created from delegation policy.",
      metadata_json: JSON.stringify({
        policy_id: policy.id,
        policy_code: policy.policy_code,
      }),
    });

    await this.logAudit(associationId, {
      module_key: "APPROVAL",
      entity_type: "APPROVAL_REQUEST",
      entity_id: requestId,
      action: "CREATED",
      action_label: "Approval request created",
      actor_id: body.requested_by || null,
      after_json: JSON.stringify({
        request_id: requestId,
        policy_id: policy.id,
        policy_code: policy.policy_code,
        module_key: policy.module_key,
        entity_type: policy.entity_type,
        source_entity_id: body.entity_id,
        title: body.title,
        status: "PENDING",
      }),
      metadata_json: JSON.stringify({
        source: "approval_engine",
        generated_steps: policySteps.results.length,
      }),
      remarks: "Approval request created from Delegation Matrix policy.",
    });

    return { id: requestId };
  }

  async approveStep(associationId: string, requestId: string, body: any) {
    return this.actOnStep(associationId, requestId, {
      action: "APPROVED",
      actor_id: body.actor_id,
      remarks: body.remarks,
    });
  }

  async rejectStep(associationId: string, requestId: string, body: any) {
    return this.actOnStep(associationId, requestId, {
      action: "REJECTED",
      actor_id: body.actor_id,
      remarks: body.remarks,
    });
  }

  private async actOnStep(
    associationId: string,
    requestId: string,
    input: {
      action: "APPROVED" | "REJECTED";
      actor_id?: string;
      remarks?: string;
    }
  ) {
    const request = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_requests
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(requestId, associationId)
      .first<any>();

    if (!request) {
      throw new Error("Approval request not found.");
    }

    if (request.status === "APPROVED" || request.status === "REJECTED") {
      throw new Error("Approval request is already closed.");
    }

    const currentStep = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_steps
        WHERE approval_request_id = ?
          AND association_id = ?
          AND step_number = ?
          AND status = 'PENDING'
        LIMIT 1
        `
      )
      .bind(requestId, associationId, Number(request.current_step_number || 1))
      .first<any>();

    if (!currentStep) {
      throw new Error("No pending current approval step found.");
    }

    const now = new Date().toISOString();

    if (input.action === "REJECTED") {
      await this.db
        .prepare(
          `
          UPDATE approval_engine_steps
          SET status = 'REJECTED',
              acted_by = ?,
              acted_at = ?,
              remarks = ?,
              updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(
          input.actor_id || null,
          now,
          input.remarks || null,
          currentStep.id,
          associationId
        )
        .run();

      await this.db
        .prepare(
          `
          UPDATE approval_engine_requests
          SET status = 'REJECTED',
              updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(requestId, associationId)
        .run();

      await this.logHistory(associationId, requestId, currentStep.id, {
        action: "REJECTED",
        action_by: input.actor_id || null,
        remarks: input.remarks || null,
        metadata_json: null,
      });

      await this.logAudit(associationId, {
        module_key: "APPROVAL",
        entity_type: "APPROVAL_REQUEST",
        entity_id: requestId,
        action: "REJECTED",
        action_label: "Approval request rejected",
        actor_id: input.actor_id || null,
        before_json: JSON.stringify({
          status: request.status,
          current_step_number: request.current_step_number,
        }),
        after_json: JSON.stringify({
          status: "REJECTED",
          rejected_step_id: currentStep.id,
          rejected_step_number: currentStep.step_number,
          rejected_step_name: currentStep.step_name,
        }),
        metadata_json: JSON.stringify({
          source: "approval_engine",
          step_id: currentStep.id,
          step_name: currentStep.step_name,
        }),
        remarks: input.remarks || null,
      });

      return { id: requestId, status: "REJECTED" };
    }

    await this.db
      .prepare(
        `
        UPDATE approval_engine_steps
        SET status = 'APPROVED',
            acted_by = ?,
            acted_at = ?,
            remarks = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(
        input.actor_id || null,
        now,
        input.remarks || null,
        currentStep.id,
        associationId
      )
      .run();

    await this.logHistory(associationId, requestId, currentStep.id, {
      action: "APPROVED",
      action_by: input.actor_id || null,
      remarks: input.remarks || null,
      metadata_json: null,
    });

    await this.logAudit(associationId, {
      module_key: "APPROVAL",
      entity_type: "APPROVAL_STEP",
      entity_id: currentStep.id,
      action: "APPROVED",
      action_label: "Approval step approved",
      actor_id: input.actor_id || null,
      before_json: JSON.stringify({
        status: currentStep.status,
      }),
      after_json: JSON.stringify({
        status: "APPROVED",
        request_id: requestId,
        step_number: currentStep.step_number,
        step_name: currentStep.step_name,
      }),
      metadata_json: JSON.stringify({
        source: "approval_engine",
        approval_request_id: requestId,
      }),
      remarks: input.remarks || null,
    });

    const nextStep = await this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_steps
        WHERE approval_request_id = ?
          AND association_id = ?
          AND status = 'PENDING'
        ORDER BY step_number ASC
        LIMIT 1
        `
      )
      .bind(requestId, associationId)
      .first<any>();

    if (nextStep) {
      await this.db
        .prepare(
          `
          UPDATE approval_engine_requests
          SET status = 'IN_PROGRESS',
              current_step_number = ?,
              updated_at = datetime('now')
          WHERE id = ?
            AND association_id = ?
          `
        )
        .bind(nextStep.step_number, requestId, associationId)
        .run();

      await this.logAudit(associationId, {
        module_key: "APPROVAL",
        entity_type: "APPROVAL_REQUEST",
        entity_id: requestId,
        action: "UPDATED",
        action_label: "Approval request moved to next step",
        actor_id: input.actor_id || null,
        before_json: JSON.stringify({
          status: request.status,
          current_step_number: request.current_step_number,
        }),
        after_json: JSON.stringify({
          status: "IN_PROGRESS",
          current_step_number: nextStep.step_number,
          current_step_name: nextStep.step_name,
        }),
        metadata_json: JSON.stringify({
          source: "approval_engine",
          next_step_id: nextStep.id,
        }),
        remarks: "Approval request moved to next pending step.",
      });

      return {
        id: requestId,
        status: "IN_PROGRESS",
        current_step_number: nextStep.step_number,
      };
    }

    await this.db
      .prepare(
        `
        UPDATE approval_engine_requests
        SET status = 'APPROVED',
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(requestId, associationId)
      .run();

    await this.logHistory(associationId, requestId, null, {
      action: "COMPLETED",
      action_by: input.actor_id || null,
      remarks: "Approval request completed.",
      metadata_json: null,
    });

    await this.logAudit(associationId, {
      module_key: "APPROVAL",
      entity_type: "APPROVAL_REQUEST",
      entity_id: requestId,
      action: "COMPLETED",
      action_label: "Approval request completed",
      actor_id: input.actor_id || null,
      before_json: JSON.stringify({
        status: request.status,
        current_step_number: request.current_step_number,
      }),
      after_json: JSON.stringify({
        status: "APPROVED",
      }),
      metadata_json: JSON.stringify({
        source: "approval_engine",
      }),
      remarks: "Approval request completed successfully.",
    });

    return { id: requestId, status: "APPROVED" };
  }

  private async logHistory(
    associationId: string,
    requestId: string,
    stepId: string | null,
    input: {
      action: string;
      action_by?: string | null;
      remarks?: string | null;
      metadata_json?: string | null;
    }
  ) {
    await this.db
      .prepare(
        `
        INSERT INTO approval_engine_history (
          id,
          association_id,
          approval_request_id,
          approval_step_id,
          action,
          action_by,
          action_at,
          remarks,
          metadata_json,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `
      )
      .bind(
        crypto.randomUUID(),
        associationId,
        requestId,
        stepId,
        input.action,
        input.action_by || null,
        new Date().toISOString(),
        input.remarks || null,
        input.metadata_json || null
      )
      .run();
  }

  private async logAudit(
    associationId: string,
    input: {
      module_key: string;
      entity_type: string;
      entity_id?: string | null;
      action: string;
      action_label?: string | null;
      actor_id?: string | null;
      actor_name?: string | null;
      actor_email?: string | null;
      before_json?: string | null;
      after_json?: string | null;
      metadata_json?: string | null;
      remarks?: string | null;
      ip_address?: string | null;
      user_agent?: string | null;
    }
  ) {
    await this.db
      .prepare(
        `
        INSERT INTO administration_audit_log (
          id,
          association_id,
          module_key,
          entity_type,
          entity_id,
          action,
          action_label,
          actor_id,
          actor_name,
          actor_email,
          before_json,
          after_json,
          metadata_json,
          remarks,
          ip_address,
          user_agent,
          created_at
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
        `
      )
      .bind(
        crypto.randomUUID(),
        associationId,
        String(input.module_key || "ADMINISTRATION").trim().toUpperCase(),
        String(input.entity_type || "GENERAL").trim().toUpperCase(),
        input.entity_id || null,
        String(input.action || "EVENT").trim().toUpperCase(),
        input.action_label || null,
        input.actor_id || null,
        input.actor_name || null,
        input.actor_email || null,
        input.before_json || null,
        input.after_json || null,
        input.metadata_json || null,
        input.remarks || null,
        input.ip_address || null,
        input.user_agent || null
      )
      .run();
  }
}