export const AuditTypes = {
  CREATE: "CREATE",
  UPDATE: "UPDATE",
  DELETE: "DELETE",
  POST: "POST",
  APPROVE: "APPROVE",
  REJECT: "REJECT",
} as const;

export type AuditType =
  (typeof AuditTypes)[keyof typeof AuditTypes];