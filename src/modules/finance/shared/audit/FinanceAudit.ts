import type { AuditType } from "./AuditTypes";

export interface FinanceAuditEntry {
  module: string;
  entity: string;
  entityId: string;
  action: AuditType;
  userId: string | null;
  occurredAt: string;
  before?: unknown;
  after?: unknown;
}

export class FinanceAudit {
  static async log(
    entry: FinanceAuditEntry,
  ): Promise<void> {
    console.info("[FINANCE AUDIT]", entry);
  }
}