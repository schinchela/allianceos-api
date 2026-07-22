export type SettlementIdempotencyStatus =
  | "RESERVED"
  | "COMPLETED"
  | "FAILED";

export interface SettlementIdempotencyRecord {
  id: string;

  tenantId: string;
  financeTenantId: string;
  organizationId: string;

  endpoint: string;
  idempotencyKey: string;

  requestHash?: string | null;
  status: SettlementIdempotencyStatus;

  response?: Record<string, unknown> | null;
  error?: Record<string, unknown> | null;

  expiresAt?: string | null;

  createdAt: string;
  createdBy?: string | null;
  updatedAt: string;
  updatedBy?: string | null;
}

export interface ReserveSettlementIdempotencyInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  endpoint: string;
  idempotencyKey: string;
  requestHash?: string | null;
  expiresAt?: string | null;
  userId?: string | null;
}

export interface CompleteSettlementIdempotencyInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  endpoint: string;
  idempotencyKey: string;
  response: Record<string, unknown>;
  userId?: string | null;
}

export interface FailSettlementIdempotencyInput {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  endpoint: string;
  idempotencyKey: string;
  error: Record<string, unknown>;
  userId?: string | null;
}