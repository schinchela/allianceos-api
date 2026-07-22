import type {
  CreateTransactionStatutorySnapshotInput,
  TransactionStatutorySnapshot,
} from "../entities/transactionStatutorySnapshot.types";

function parseDetermination(
  value: string,
): TransactionStatutorySnapshot["determination"] {
  return JSON.parse(
    value,
  ) as TransactionStatutorySnapshot["determination"];
}

function mapSnapshot(
  row: any,
): TransactionStatutorySnapshot {
  return {
    id: row.id,
    tenantId: row.tenant_id,
    financeTenantId:
      row.finance_tenant_id,
    organizationId:
      row.organization_id,
    documentType:
      row.document_type,
    documentId: row.document_id,
    documentLineId:
      row.document_line_id,
    documentLineNumber: Number(
      row.document_line_number,
    ),
    providerCode:
      row.provider_code,
    countryCode: row.country_code,
    lawCode: row.law_code,
    lawVersion: row.law_version,
    transactionDate:
      row.transaction_date,
    classificationSystem:
      row.classification_system,
    requestedClassificationCode:
      row.requested_classification_code,
    resolvedClassificationId:
      row.resolved_classification_id,
    resolvedClassificationCode:
      row.resolved_classification_code,
    resolvedClassificationDescription:
      row.resolved_classification_description,
    resolvedClassificationEffectiveFrom:
      row.resolved_classification_effective_from,
    resolvedClassificationEffectiveTo:
      row.resolved_classification_effective_to ??
      null,
    selectedRateId:
      row.selected_rate_id,
    selectedRateEffectiveFrom:
      row.selected_rate_effective_from,
    selectedRateEffectiveTo:
      row.selected_rate_effective_to ??
      null,
    taxability: row.taxability,
    rateEntryType:
      row.rate_entry_type,
    totalGstRate: Number(
      row.total_gst_rate,
    ),
    cgstRate: Number(row.cgst_rate),
    sgstRate: Number(row.sgst_rate),
    igstRate: Number(row.igst_rate),
    utgstRate: Number(row.utgst_rate),
    cessRate:
      row.cess_rate === null ||
      row.cess_rate === undefined
        ? null
        : Number(row.cess_rate),
    cessAmount:
      row.cess_amount === null ||
      row.cess_amount === undefined
        ? null
        : Number(row.cess_amount),
    cessUnitCode:
      row.cess_unit_code ?? null,
    cessCalculationBasis:
      row.cess_calculation_basis ??
      null,
    reverseChargeApplicable:
      Boolean(
        row.reverse_charge_applicable,
      ),
    reverseChargeCategory:
      row.reverse_charge_category ??
      null,
    inputTaxCreditAllowed:
      row.input_tax_credit_allowed ===
        null ||
      row.input_tax_credit_allowed ===
        undefined
        ? null
        : Boolean(
            row.input_tax_credit_allowed,
          ),
    notificationNumber:
      row.notification_number,
    notificationDate:
      row.notification_date ?? null,
    notificationSerialNumber:
      row.notification_serial_number ??
      null,
    determinationVersion:
      row.determination_version,
    determination:
      parseDetermination(
        row.determination_json,
      ),
    determinationHash:
      row.determination_hash,
    snapshotStatus:
      row.snapshot_status,
    createdAt: row.created_at,
    createdBy: row.created_by ?? null,
    statusChangedAt:
      row.status_changed_at ?? null,
    statusChangedBy:
      row.status_changed_by ?? null,
    statusChangeReason:
      row.status_change_reason ?? null,
    supersededByDocumentType:
      row.superseded_by_document_type ??
      null,
    supersededByDocumentId:
      row.superseded_by_document_id ??
      null,
  };
}

export class TransactionStatutorySnapshotRepository {
  public constructor(
    private readonly db: D1Database,
  ) {}

  public async createMany(
    inputs:
      CreateTransactionStatutorySnapshotInput[],
  ): Promise<void> {
    if (inputs.length === 0) {
      return;
    }

    await this.db.batch(
      inputs.map((input) => {
        const snapshot =
          input.snapshot;

        return this.db
          .prepare(`
            INSERT INTO finance_transaction_statutory_snapshots (
              id,
              tenant_id,
              finance_tenant_id,
              organization_id,
              document_type,
              document_id,
              document_line_id,
              document_line_number,
              provider_code,
              country_code,
              law_code,
              law_version,
              transaction_date,
              classification_system,
              requested_classification_code,
              resolved_classification_id,
              resolved_classification_code,
              resolved_classification_description,
              resolved_classification_effective_from,
              resolved_classification_effective_to,
              selected_rate_id,
              selected_rate_effective_from,
              selected_rate_effective_to,
              taxability,
              rate_entry_type,
              total_gst_rate,
              cgst_rate,
              sgst_rate,
              igst_rate,
              utgst_rate,
              cess_rate,
              cess_amount,
              cess_unit_code,
              cess_calculation_basis,
              reverse_charge_applicable,
              reverse_charge_category,
              input_tax_credit_allowed,
              notification_number,
              notification_date,
              notification_serial_number,
              determination_version,
              determination_json,
              determination_hash,
              snapshot_status,
              created_at,
              created_by
            )
            VALUES (
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
              ?, ?, ?, ?, ?, ?
            )
          `)
          .bind(
            input.id,
            input.tenantId,
            input.financeTenantId,
            input.organizationId,
            input.documentType,
            input.documentId,
            input.documentLineId,
            input.documentLineNumber,
            snapshot.providerCode,
            snapshot.countryCode,
            snapshot.lawCode,
            snapshot.lawVersion,
            snapshot.transactionDate,
            snapshot.classificationSystem,
            snapshot.requestedClassificationCode,
            snapshot.resolvedClassificationId,
            snapshot.resolvedClassificationCode,
            snapshot.resolvedClassificationDescription,
            snapshot.resolvedClassificationEffectiveFrom,
            snapshot.resolvedClassificationEffectiveTo,
            snapshot.selectedRateId,
            snapshot.selectedRateEffectiveFrom,
            snapshot.selectedRateEffectiveTo,
            snapshot.taxability,
            snapshot.rateEntryType,
            snapshot.totalGstRate,
            snapshot.cgstRate,
            snapshot.sgstRate,
            snapshot.igstRate,
            snapshot.utgstRate,
            snapshot.cessRate,
            snapshot.cessAmount,
            snapshot.cessUnitCode,
            snapshot.cessCalculationBasis,
            snapshot.reverseChargeApplicable
              ? 1
              : 0,
            snapshot.reverseChargeCategory,
            snapshot.inputTaxCreditAllowed ===
              null
              ? null
              : snapshot.inputTaxCreditAllowed
                ? 1
                : 0,
            snapshot.notificationNumber,
            snapshot.notificationDate,
            snapshot.notificationSerialNumber,
            snapshot.determinationVersion,
            JSON.stringify(
              input.determination,
            ),
            input.determinationHash,
            "ACTIVE",
            input.createdAt,
            input.createdBy ?? null,
          );
      }),
    );
  }

  public async listActiveForDocument(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType:
        TransactionStatutorySnapshot["documentType"];
      documentId: string;
    },
  ): Promise<
    TransactionStatutorySnapshot[]
  > {
    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_transaction_statutory_snapshots
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND document_type = ?
          AND document_id = ?
          AND snapshot_status = 'ACTIVE'
        ORDER BY
          document_line_number ASC,
          created_at ASC
      `)
      .bind(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.documentType,
        input.documentId,
      )
      .all();

    return (
      result.results ?? []
    ).map(mapSnapshot);
  }

  public async listHistoryForDocument(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType:
        TransactionStatutorySnapshot["documentType"];
      documentId: string;
    },
  ): Promise<TransactionStatutorySnapshot[]> {
    const result = await this.db
      .prepare(`
        SELECT *
        FROM finance_transaction_statutory_snapshots
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND document_type = ?
          AND document_id = ?
        ORDER BY document_line_number ASC, created_at ASC
      `)
      .bind(
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.documentType,
        input.documentId,
      )
      .all();

    return (result.results ?? []).map(mapSnapshot);
  }

  public async transitionActiveForDocument(
    input: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      documentType:
        TransactionStatutorySnapshot["documentType"];
      documentId: string;
      toStatus: "REVERSED" | "SUPERSEDED";
      changedAt: string;
      changedBy?: string | null;
      reason: string;
      supersededByDocumentType?:
        TransactionStatutorySnapshot["documentType"] | null;
      supersededByDocumentId?: string | null;
    },
  ): Promise<number> {
    const result = await this.db
      .prepare(`
        UPDATE finance_transaction_statutory_snapshots
        SET
          snapshot_status = ?,
          status_changed_at = ?,
          status_changed_by = ?,
          status_change_reason = ?,
          superseded_by_document_type = ?,
          superseded_by_document_id = ?
        WHERE tenant_id = ?
          AND finance_tenant_id = ?
          AND organization_id = ?
          AND document_type = ?
          AND document_id = ?
          AND snapshot_status = 'ACTIVE'
      `)
      .bind(
        input.toStatus,
        input.changedAt,
        input.changedBy ?? null,
        input.reason,
        input.supersededByDocumentType ?? null,
        input.supersededByDocumentId ?? null,
        input.tenantId,
        input.financeTenantId,
        input.organizationId,
        input.documentType,
        input.documentId,
      )
      .run();

    return Number(result.meta?.changes ?? 0);
  }

}
