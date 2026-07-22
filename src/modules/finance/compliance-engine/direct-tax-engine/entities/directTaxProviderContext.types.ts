/**
 * AllianceOS Finance
 * Compliance Engine
 * Direct Tax Engine
 *
 * File:
 * directTaxProviderContext.types.ts
 *
 * Package:
 * DTX-047D
 */

export interface DirectTaxProviderContext {
  db?: D1Database;

  requestId?: string;

  userId?: string | null;

  timezone?: string;

  locale?: string;

  metadata?: Record<string, unknown>;
}