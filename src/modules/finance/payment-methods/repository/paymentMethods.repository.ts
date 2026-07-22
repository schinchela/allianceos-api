import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";

import {
  mapPaymentMethodRow,
  type PaymentMethodEntity,
  type PaymentMethodRow,
} from "../entities/paymentMethods.entity";

import type {
  FinanceD1Database,
  PaymentMethodDirection,
  PaymentMethodFamily,
  PaymentMethodStatus,
} from "../types/paymentMethods.types";

export interface PaymentMethodListFilters {
  status?: PaymentMethodStatus;
  methodFamily?: PaymentMethodFamily;
  direction?: PaymentMethodDirection;
}

export class PaymentMethodsRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async resolvePublicContext(
    tenantCode: string,
    organizationId: string,
  ) {
    return this.resolveContext(
      tenantCode,
      organizationId,
    );
  }

  async findAccount(
    financeTenantId: string,
    organizationId: string,
    accountId: string,
  ): Promise<{
    id: string;
    status: string;
    accountType: string;
    postingAllowed: number;
  } | null> {
    const row = await this.first<{
      id: string;
      status: string;
      account_type: string;
      posting_allowed: number;
    }>(
      `SELECT id, status, account_type, posting_allowed
       FROM finance_accounts
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, accountId],
    );

    return row
      ? {
          id: row.id,
          status: row.status,
          accountType: row.account_type,
          postingAllowed: row.posting_allowed,
        }
      : null;
  }

  async findById(
    financeTenantId: string,
    organizationId: string,
    id: string,
  ): Promise<PaymentMethodEntity | null> {
    const row = await this.first<PaymentMethodRow>(
      `SELECT *
       FROM finance_payment_methods
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, id],
    );

    return row ? mapPaymentMethodRow(row) : null;
  }

  async findByCode(
    financeTenantId: string,
    organizationId: string,
    code: string,
  ): Promise<PaymentMethodEntity | null> {
    const row = await this.first<PaymentMethodRow>(
      `SELECT *
       FROM finance_payment_methods
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND code = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, code],
    );

    return row ? mapPaymentMethodRow(row) : null;
  }

  async list(
    financeTenantId: string,
    organizationId: string,
    filters: PaymentMethodListFilters,
  ): Promise<PaymentMethodEntity[]> {
    const where = [
      "finance_tenant_id = ?",
      "organization_id = ?",
      "deleted_at IS NULL",
    ];

    const bindings: Array<string | number> = [
      financeTenantId,
      organizationId,
    ];

    if (filters.status) {
      where.push("status = ?");
      bindings.push(filters.status);
    }

    if (filters.methodFamily) {
      where.push("method_family = ?");
      bindings.push(filters.methodFamily);
    }

    if (filters.direction) {
      where.push("direction = ?");
      bindings.push(filters.direction);
    }

    const rows = await this.all<PaymentMethodRow>(
      `SELECT *
       FROM finance_payment_methods
       WHERE ${where.join(" AND ")}
       ORDER BY name ASC, code ASC`,
      bindings,
    );

    return rows.map(mapPaymentMethodRow);
  }

  async create(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    code: string;
    name: string;
    description: string | null;
    methodFamily: string;
    direction: string;
    defaultSettlementAccountId: string | null;
    requiresInstrumentNumber: boolean;
    requiresInstrumentDate: boolean;
    requiresMaturityDate: boolean;
    requiresBankReference: boolean;
    requiresTransactionReference: boolean;
    clearingRequired: boolean;
    reconciliationRequired: boolean;
    cashEquivalent: boolean;
    supportedTransactionTypes: string[];
    metadata: Record<string, unknown> | null;
    userId: string | null;
    now: string;
  }): Promise<PaymentMethodEntity> {
    await this.run(
      `INSERT INTO finance_payment_methods (
         id,
         finance_tenant_id,
         organization_id,
         code,
         name,
         description,
         method_family,
         direction,
         default_settlement_account_id,
         requires_instrument_number,
         requires_instrument_date,
         requires_maturity_date,
         requires_bank_reference,
         requires_transaction_reference,
         clearing_required,
         reconciliation_required,
         cash_equivalent,
         supported_transaction_types_json,
         metadata_json,
         status,
         created_at,
         created_by,
         updated_at,
         updated_by,
         version
       ) VALUES (
         ?, ?, ?, ?, ?, ?, ?, ?, ?,
         ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
         'ACTIVE', ?, ?, ?, ?, 1
       )`,
      [
        record.id,
        record.financeTenantId,
        record.organizationId,
        record.code,
        record.name,
        record.description,
        record.methodFamily,
        record.direction,
        record.defaultSettlementAccountId,
        record.requiresInstrumentNumber ? 1 : 0,
        record.requiresInstrumentDate ? 1 : 0,
        record.requiresMaturityDate ? 1 : 0,
        record.requiresBankReference ? 1 : 0,
        record.requiresTransactionReference ? 1 : 0,
        record.clearingRequired ? 1 : 0,
        record.reconciliationRequired ? 1 : 0,
        record.cashEquivalent ? 1 : 0,
        JSON.stringify(record.supportedTransactionTypes),
        record.metadata
          ? JSON.stringify(record.metadata)
          : null,
        record.now,
        record.userId,
        record.now,
        record.userId,
      ],
    );

    return this.findById(
      record.financeTenantId,
      record.organizationId,
      record.id,
    ) as Promise<PaymentMethodEntity>;
  }

  async update(record: {
    id: string;
    financeTenantId: string;
    organizationId: string;
    expectedVersion: number;
    values: Record<string, unknown>;
    userId: string | null;
    now: string;
  }): Promise<PaymentMethodEntity | null> {
    const mapping: Record<string, string> = {
      code: "code",
      name: "name",
      description: "description",
      methodFamily: "method_family",
      direction: "direction",
      defaultSettlementAccountId:
        "default_settlement_account_id",
      requiresInstrumentNumber:
        "requires_instrument_number",
      requiresInstrumentDate:
        "requires_instrument_date",
      requiresMaturityDate:
        "requires_maturity_date",
      requiresBankReference:
        "requires_bank_reference",
      requiresTransactionReference:
        "requires_transaction_reference",
      clearingRequired: "clearing_required",
      reconciliationRequired:
        "reconciliation_required",
      cashEquivalent: "cash_equivalent",
      supportedTransactionTypes:
        "supported_transaction_types_json",
      metadata: "metadata_json",
      status: "status",
    };

    const booleanKeys = new Set([
      "requiresInstrumentNumber",
      "requiresInstrumentDate",
      "requiresMaturityDate",
      "requiresBankReference",
      "requiresTransactionReference",
      "clearingRequired",
      "reconciliationRequired",
      "cashEquivalent",
    ]);

    const jsonKeys = new Set([
      "supportedTransactionTypes",
      "metadata",
    ]);

    const columns: string[] = [];
    const bindings: Array<string | number | null> = [];

    for (const [key, column] of Object.entries(mapping)) {
      if (!(key in record.values)) continue;

      let value = record.values[key];

      if (booleanKeys.has(key)) {
        value = value ? 1 : 0;
      }

      if (jsonKeys.has(key)) {
        value = value === null
          ? null
          : JSON.stringify(value);
      }

      columns.push(`${column} = ?`);
      bindings.push(value as string | number | null);
    }

    if (!columns.length) {
      return this.findById(
        record.financeTenantId,
        record.organizationId,
        record.id,
      );
    }

    columns.push(
      "updated_at = ?",
      "updated_by = ?",
      "version = version + 1",
    );

    bindings.push(
      record.now,
      record.userId,
      record.financeTenantId,
      record.organizationId,
      record.id,
      record.expectedVersion,
    );

    const result = await this.run(
      `UPDATE finance_payment_methods
       SET ${columns.join(", ")}
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND version = ?
         AND deleted_at IS NULL`,
      bindings,
    );

    if ((result.meta?.changes ?? 0) === 0) {
      return null;
    }

    return this.findById(
      record.financeTenantId,
      record.organizationId,
      record.id,
    );
  }

  async archive(
    financeTenantId: string,
    organizationId: string,
    id: string,
    expectedVersion: number,
    userId: string | null,
    now: string,
  ): Promise<boolean> {
    const result = await this.run(
      `UPDATE finance_payment_methods
       SET deleted_at = ?,
           deleted_by = ?,
           updated_at = ?,
           updated_by = ?,
           version = version + 1
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND id = ?
         AND version = ?
         AND deleted_at IS NULL`,
      [
        now,
        userId,
        now,
        userId,
        financeTenantId,
        organizationId,
        id,
        expectedVersion,
      ],
    );

    return (result.meta?.changes ?? 0) > 0;
  }
}
