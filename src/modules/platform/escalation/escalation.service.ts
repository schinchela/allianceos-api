type EscalationRule = {
  id: string;
  policy_id: string;
  level_number: number;
  trigger_after_minutes: number;
  action_type: "NOTIFY" | "ESCALATE" | "REASSIGN" | "AUTO_APPROVE";
  trigger_type: "ON_CREATE" | "ON_DELAY" | "ON_UPDATE" | "CRON_ONLY";
  target_type: string;
  target_value: string | null;
  message: string | null;
};

type EscalationInstance = {
  id: string;
  policy_id: string;
  tenant_id: string;
  entity_type: string;
  entity_id: string;
  current_level: number;
  status: string;
  next_trigger_at: string;
  last_escalated_at: string | null;
};

type ExecutionMode =
  | "ACTIVE"
  | "NOTIFY_ONLY"
  | "AUDIT_ONLY"
  | "DISABLED"
  | "SIMULATION";

export class EscalationService {
  constructor(private db: any) {}

  async run() {
    return this.processDueEscalations();
  }

  async togglePolicy(
    tenantId: string,
    module: string,
    entityType: string,
    enabled: boolean
  ) {
    const existing = await this.db
      .prepare(
        `
        SELECT *
        FROM approvals_escalation_policies
        WHERE tenant_id = ?
          AND module = ?
          AND entity_type = ?
        `
      )
      .bind(tenantId, module, entityType)
      .first();

    if (existing) {
      await this.db
        .prepare(
          `
          UPDATE approvals_escalation_policies
          SET enabled = ?,
              updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
          `
        )
        .bind(enabled ? 1 : 0, existing.id)
        .run();

      return existing.id;
    }

    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO approvals_escalation_policies (
          id,
          tenant_id,
          module,
          entity_type,
          enabled,
          sla_duration_minutes,
          escalation_enabled,
          execution_mode
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        tenantId,
        String(module || "").trim().toUpperCase(),
        String(entityType || "").trim().toUpperCase(),
        enabled ? 1 : 0,
        1440,
        enabled ? 1 : 0,
        "ACTIVE"
      )
      .run();

    return id;
  }

  async createRule(policyId: string, rule: EscalationRule) {
    const id = crypto.randomUUID();

    await this.db
      .prepare(
        `
        INSERT INTO approvals_escalation_rules (
          id,
          policy_id,
          level_number,
          trigger_after_minutes,
          action_type,
          trigger_type,
          target_type,
          target_value,
          message
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `
      )
      .bind(
        id,
        policyId,
        Number(rule.level_number || 1),
        Number(rule.trigger_after_minutes || 60),
        rule.action_type,
        rule.trigger_type || "ON_DELAY",
        rule.target_type,
        rule.target_value || null,
        rule.message || null
      )
      .run();

    return id;
  }

  async createInstance(
    tenantId: string,
    policyId: string,
    entityType: string,
    entityId: string
  ) {
    const policy = await this.db
      .prepare(
        `
        SELECT *
        FROM approvals_escalation_policies
        WHERE id = ?
        `
      )
      .bind(policyId)
      .first();

    if (!policy || Number(policy.enabled) !== 1) return null;

    const existing = await this.db
      .prepare(
        `
        SELECT *
        FROM approvals_escalation_instances
        WHERE tenant_id = ?
          AND policy_id = ?
          AND entity_type = ?
          AND entity_id = ?
          AND status = 'ACTIVE'
        LIMIT 1
        `
      )
      .bind(tenantId, policyId, entityType, entityId)
      .first();

    if (existing) return existing.id;

    const sla = Number(policy.sla_duration_minutes ?? 1440);
    const id = crypto.randomUUID();
    const nextTriggerAt = new Date(Date.now() + sla * 60000).toISOString();

    await this.db
      .prepare(
        `
        INSERT INTO approvals_escalation_instances (
          id,
          policy_id,
          tenant_id,
          entity_type,
          entity_id,
          current_level,
          status,
          next_trigger_at
        )
        VALUES (?, ?, ?, ?, ?, 0, 'ACTIVE', ?)
        `
      )
      .bind(
        id,
        policyId,
        tenantId,
        String(entityType || "").trim().toUpperCase(),
        entityId,
        nextTriggerAt
      )
      .run();

    await this.logAudit(tenantId, {
      module_key: "ESCALATION",
      entity_type: "ESCALATION_INSTANCE",
      entity_id: id,
      action: "CREATED",
      action_label: "Escalation instance created",
      metadata_json: JSON.stringify({
        policy_id: policyId,
        source_entity_type: entityType,
        source_entity_id: entityId,
        next_trigger_at: nextTriggerAt,
      }),
      remarks: "Escalation tracking started.",
    });

    return id;
  }

  async processDueEscalations() {
    const now = new Date().toISOString();

    const due = await this.db
      .prepare(
        `
        SELECT *
        FROM approvals_escalation_instances
        WHERE status = 'ACTIVE'
          AND next_trigger_at <= ?
        `
      )
      .bind(now)
      .all();

    for (const inst of due.results as EscalationInstance[]) {
      await this.processInstance(inst);
    }

    return due.results.length;
  }

  async processInstance(instance: EscalationInstance) {
    const approval = await this.getApprovalEngineRequest(instance);

    if (!approval) {
      await this.markResolved(instance.id);
      return;
    }

    if (approval.status === "APPROVED" || approval.status === "REJECTED") {
      await this.markResolved(instance.id);
      return;
    }

    const rules = await this.db
      .prepare(
        `
        SELECT *
        FROM approvals_escalation_rules
        WHERE policy_id = ?
        ORDER BY level_number ASC
        `
      )
      .bind(instance.policy_id)
      .all();

    const list = rules.results as EscalationRule[];
    const nextLevel = Number(instance.current_level || 0) + 1;
    const rule = list.find((r) => Number(r.level_number) === nextLevel);

    if (!rule) {
      await this.markResolved(instance.id);
      return;
    }

    await this.executeRule(instance, rule, approval);

    const nextTriggerAt = new Date(
      Date.now() + Number(rule.trigger_after_minutes || 60) * 60000
    ).toISOString();

    await this.db
      .prepare(
        `
        UPDATE approvals_escalation_instances
        SET current_level = ?,
            last_escalated_at = ?,
            next_trigger_at = ?,
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(nextLevel, new Date().toISOString(), nextTriggerAt, instance.id)
      .run();
  }

  async executeRule(
    instance: EscalationInstance,
    rule: EscalationRule,
    approval: any
  ) {
    const eventId = crypto.randomUUID();

    const policy = await this.db
      .prepare(
        `
        SELECT *
        FROM approvals_escalation_policies
        WHERE id = ?
        `
      )
      .bind(instance.policy_id)
      .first();

    const mode: ExecutionMode = policy?.execution_mode || "ACTIVE";

    await this.db
      .prepare(
        `
        INSERT INTO approvals_escalation_events (
          id,
          instance_id,
          event_type,
          payload
        )
        VALUES (?, ?, ?, ?)
        `
      )
      .bind(
        eventId,
        instance.id,
        rule.action_type,
        JSON.stringify({
          rule,
          mode,
          approval_request_id: approval.id,
          approval_title: approval.title,
        })
      )
      .run();

    await this.logAudit(instance.tenant_id, {
      module_key: "ESCALATION",
      entity_type: "ESCALATION_EVENT",
      entity_id: eventId,
      action: rule.action_type,
      action_label: `Escalation ${formatAction(rule.action_type)}`,
      metadata_json: JSON.stringify({
        instance_id: instance.id,
        rule_id: rule.id,
        rule_level: rule.level_number,
        mode,
        approval_request_id: approval.id,
      }),
      remarks: rule.message || `Escalation rule executed for ${approval.title}.`,
    });

    if (mode === "DISABLED") return;

    if (mode === "AUDIT_ONLY") {
      await this.logApprovalHistory(approval.id, instance.tenant_id, {
        action: "ESCALATION_AUDIT",
        remarks: rule.message || "Escalation audit event recorded.",
        metadata_json: JSON.stringify({
          instance_id: instance.id,
          rule_id: rule.id,
          mode,
        }),
      });

      return;
    }

    if (mode === "SIMULATION") {
      await this.logSimulation(instance, rule, approval);
      return;
    }

    switch (rule.action_type) {
      case "NOTIFY":
        await this.createNotification(instance, rule, approval);
        break;

      case "ESCALATE":
        if (mode === "ACTIVE") {
          await this.escalateApproval(instance, rule, approval);
        }
        break;

      case "REASSIGN":
        if (mode === "ACTIVE") {
          await this.reassignApprover(instance, rule, approval);
        }
        break;

      case "AUTO_APPROVE":
        if (mode === "ACTIVE") {
          await this.autoApprove(instance, rule, approval);
        }
        break;
    }
  }

  async logSimulation(
    instance: EscalationInstance,
    rule: EscalationRule,
    approval: any
  ) {
    await this.createSystemNotification(
      instance.tenant_id,
      "ESCALATION SIMULATION",
      `Would execute ${rule.action_type} on ${approval.title}`
    );

    await this.logApprovalHistory(approval.id, instance.tenant_id, {
      action: "ESCALATION_SIMULATION",
      remarks: `Would execute ${rule.action_type}.`,
      metadata_json: JSON.stringify({
        instance_id: instance.id,
        rule_id: rule.id,
      }),
    });
  }

  async createNotification(
    instance: EscalationInstance,
    rule: EscalationRule,
    approval: any
  ) {
    await this.createSystemNotification(
      instance.tenant_id,
      "Escalation Alert",
      rule.message || `Approval delayed: ${approval.title}`
    );

    await this.logApprovalHistory(approval.id, instance.tenant_id, {
      action: "ESCALATION_NOTIFY",
      remarks: rule.message || "Escalation notification created.",
      metadata_json: JSON.stringify({
        instance_id: instance.id,
        rule_id: rule.id,
      }),
    });
  }

  async escalateApproval(
    instance: EscalationInstance,
    rule: EscalationRule,
    approval: any
  ) {
    const currentStep = await this.getCurrentPendingStep(
      instance.tenant_id,
      approval.id,
      approval.current_step_number
    );

    await this.logApprovalHistory(approval.id, instance.tenant_id, {
      action: "ESCALATED",
      remarks: rule.message || "Approval request escalated.",
      metadata_json: JSON.stringify({
        instance_id: instance.id,
        rule_id: rule.id,
        current_step_id: currentStep?.id || null,
        current_step_number: approval.current_step_number,
      }),
    });

    await this.logAudit(instance.tenant_id, {
      module_key: "APPROVAL",
      entity_type: "APPROVAL_REQUEST",
      entity_id: approval.id,
      action: "ESCALATED",
      action_label: "Approval request escalated",
      before_json: JSON.stringify({
        status: approval.status,
        current_step_number: approval.current_step_number,
      }),
      after_json: JSON.stringify({
        status: approval.status,
        current_step_number: approval.current_step_number,
        escalation_level: instance.current_level + 1,
      }),
      metadata_json: JSON.stringify({
        source: "escalation_engine",
        instance_id: instance.id,
        rule_id: rule.id,
      }),
      remarks: rule.message || "Approval request escalated.",
    });
  }

  async reassignApprover(
    instance: EscalationInstance,
    rule: EscalationRule,
    approval: any
  ) {
    const currentStep = await this.getCurrentPendingStep(
      instance.tenant_id,
      approval.id,
      approval.current_step_number
    );

    if (!currentStep) return;

    await this.db
      .prepare(
        `
        UPDATE approval_engine_steps
        SET authority_ref = ?,
            updated_at = datetime('now')
        WHERE id = ?
          AND association_id = ?
        `
      )
      .bind(rule.target_value || currentStep.authority_ref, currentStep.id, instance.tenant_id)
      .run();

    await this.logApprovalHistory(approval.id, instance.tenant_id, {
      action: "REASSIGNED",
      remarks: rule.message || "Approval step authority reassigned.",
      metadata_json: JSON.stringify({
        instance_id: instance.id,
        rule_id: rule.id,
        step_id: currentStep.id,
        from_authority_ref: currentStep.authority_ref,
        to_authority_ref: rule.target_value,
      }),
    });

    await this.logAudit(instance.tenant_id, {
      module_key: "APPROVAL",
      entity_type: "APPROVAL_STEP",
      entity_id: currentStep.id,
      action: "UPDATED",
      action_label: "Approval step reassigned",
      before_json: JSON.stringify({
        authority_ref: currentStep.authority_ref,
      }),
      after_json: JSON.stringify({
        authority_ref: rule.target_value,
      }),
      metadata_json: JSON.stringify({
        source: "escalation_engine",
        approval_request_id: approval.id,
        instance_id: instance.id,
        rule_id: rule.id,
      }),
      remarks: rule.message || "Approval step reassigned by escalation engine.",
    });
  }

  async autoApprove(
    instance: EscalationInstance,
    rule: EscalationRule,
    approval: any
  ) {
    const currentStep = await this.getCurrentPendingStep(
      instance.tenant_id,
      approval.id,
      approval.current_step_number
    );

    if (!currentStep) return;

    const now = new Date().toISOString();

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
        "escalation-engine",
        now,
        rule.message || "Auto approved by escalation rule.",
        currentStep.id,
        instance.tenant_id
      )
      .run();

    await this.logApprovalHistory(approval.id, instance.tenant_id, {
      action: "AUTO_APPROVED",
      action_by: "escalation-engine",
      remarks: rule.message || "Current step auto approved by escalation rule.",
      metadata_json: JSON.stringify({
        instance_id: instance.id,
        rule_id: rule.id,
        step_id: currentStep.id,
      }),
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
      .bind(approval.id, instance.tenant_id)
      .first();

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
        .bind(nextStep.step_number, approval.id, instance.tenant_id)
        .run();
    } else {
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
        .bind(approval.id, instance.tenant_id)
        .run();

      await this.markResolved(instance.id);
    }

    await this.logAudit(instance.tenant_id, {
      module_key: "APPROVAL",
      entity_type: "APPROVAL_STEP",
      entity_id: currentStep.id,
      action: "APPROVED",
      action_label: "Approval step auto approved",
      before_json: JSON.stringify({
        status: currentStep.status,
      }),
      after_json: JSON.stringify({
        status: "APPROVED",
        acted_by: "escalation-engine",
      }),
      metadata_json: JSON.stringify({
        source: "escalation_engine",
        approval_request_id: approval.id,
        instance_id: instance.id,
        rule_id: rule.id,
      }),
      remarks: rule.message || "Approval step auto approved by escalation engine.",
    });
  }

  async markResolved(id: string) {
    await this.db
      .prepare(
        `
        UPDATE approvals_escalation_instances
        SET status = 'RESOLVED',
            updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
        `
      )
      .bind(id)
      .run();
  }

  private async getApprovalEngineRequest(instance: EscalationInstance) {
    return this.db
      .prepare(
        `
        SELECT *
        FROM approval_engine_requests
        WHERE id = ?
          AND association_id = ?
        LIMIT 1
        `
      )
      .bind(instance.entity_id, instance.tenant_id)
      .first();
  }

  private async getCurrentPendingStep(
    associationId: string,
    approvalRequestId: string,
    currentStepNumber: number
  ) {
    return this.db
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
      .bind(approvalRequestId, associationId, Number(currentStepNumber || 1))
      .first();
  }

  private async logApprovalHistory(
    requestId: string,
    associationId: string,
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
        null,
        input.action,
        input.action_by || "escalation-engine",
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
        String(input.module_key || "ESCALATION").trim().toUpperCase(),
        String(input.entity_type || "GENERAL").trim().toUpperCase(),
        input.entity_id || null,
        String(input.action || "EVENT").trim().toUpperCase(),
        input.action_label || null,
        input.actor_id || "escalation-engine",
        input.actor_name || "Escalation Engine",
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

  private async createSystemNotification(
    tenantId: string,
    title: string,
    message: string
  ) {
    try {
      await this.db
        .prepare(
          `
          INSERT INTO system_notifications (
            id,
            tenant_id,
            title,
            message,
            created_at
          )
          VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)
          `
        )
        .bind(crypto.randomUUID(), tenantId, title, message)
        .run();
    } catch {
      await this.logAudit(tenantId, {
        module_key: "ESCALATION",
        entity_type: "SYSTEM_NOTIFICATION",
        action: "EVENT",
        action_label: title,
        metadata_json: JSON.stringify({ message }),
        remarks:
          "Notification table unavailable. Event captured in audit log instead.",
      });
    }
  }
}

function formatAction(value: string) {
  return String(value || "")
    .toLowerCase()
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}