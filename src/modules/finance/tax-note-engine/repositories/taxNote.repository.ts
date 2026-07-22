import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  CreateTaxNoteInput,
  CreateTaxNoteLineInput,
  CreateTaxNoteTaxComponentInput,
  TaxNote,
  TaxNoteEvent,
  TaxNoteLine,
  TaxNoteListFilter,
  TaxNoteListItem,
  TaxNoteStatus,
  TaxNoteTaxComponent,
  TaxNoteTotals,
  UpdateTaxNoteInput,
} from "../entities";
import {
  TaxNoteMapper,
  type TaxNoteEventRowDb,
  type TaxNoteLineRowDb,
  type TaxNoteRowDb,
  type TaxNoteTaxComponentRowDb,
} from "./taxNote.mapper";

export class TaxNoteRepository extends BaseFinanceRepository {
  public constructor(db: FinanceD1Database) {
    super(db);
  }

  public async create(params: {
    tenantId: string;
    financeTenantId: string;
    userId: string | null;
    input: CreateTaxNoteInput;
    now: string;
  }): Promise<TaxNote> {
    const id = FinanceId.create("ftn");
    const totals = this.calculateTotals(params.input.lines);

    await this.run(
      `
      INSERT INTO finance_tax_notes (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        financial_year_id,
        tax_note_type,
        tax_note_number,
        tax_note_date,
        original_document_type,
        original_document_id,
        original_document_number,
        original_document_date,
        party_id,
        statutory_reason_code,
        statutory_reason_description,
        reference_number,
        narration,
        jurisdiction_code,
        tax_regime_code,
        place_of_supply_code,
        supply_type,
        original_taxable_amount,
        revised_taxable_amount,
        taxable_amount_difference,
        original_tax_amount,
        revised_tax_amount,
        tax_amount_difference,
        original_gross_amount,
        revised_gross_amount,
        gross_amount_difference,
        currency_code,
        legislative_version_id,
        determination_snapshot_id,
        return_period_id,
        return_period_code,
        reporting_status,
        status,
        posting_request_id,
        approved_at,
        approved_by,
        posted_at,
        posted_by,
        cancelled_at,
        cancelled_by,
        cancellation_reason,
        created_at,
        created_by,
        updated_at,
        updated_by
      )
      VALUES (
        ?, ?, ?, ?, ?,
        ?, NULL, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?,
        ?, ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?, ?,
        ?, ?,
        'NOT_READY',
        'DRAFT',
        NULL,
        NULL, NULL,
        NULL, NULL,
        NULL, NULL, NULL,
        ?, ?,
        ?, ?
      )
      `,
      [
        id,
        params.tenantId,
        params.financeTenantId,
        params.input.organizationId,
        params.input.financialYearId,
        params.input.taxNoteType,
        params.input.taxNoteDate,
        params.input.originalDocumentType,
        params.input.originalDocumentId,
        params.input.originalDocumentNumber ?? null,
        params.input.originalDocumentDate ?? null,
        params.input.partyId,
        params.input.statutoryReasonCode,
        params.input.statutoryReasonDescription ?? null,
        params.input.referenceNumber ?? null,
        params.input.narration ?? null,
        params.input.jurisdictionCode ?? "IN",
        params.input.taxRegimeCode ?? "GST",
        params.input.placeOfSupplyCode ?? null,
        params.input.supplyType ?? null,
        totals.originalTaxableAmount,
        totals.revisedTaxableAmount,
        totals.taxableAmountDifference,
        totals.originalTaxAmount,
        totals.revisedTaxAmount,
        totals.taxAmountDifference,
        totals.originalGrossAmount,
        totals.revisedGrossAmount,
        totals.grossAmountDifference,
        params.input.currencyCode ?? "INR",
        params.input.legislativeVersionId ?? null,
        params.input.determinationSnapshotId ?? null,
        params.input.returnPeriodId ?? null,
        params.input.returnPeriodCode ?? null,
        params.now,
        params.userId,
        params.now,
        params.userId,
      ],
    );

    await this.replaceLines({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      taxNoteId: id,
      lines: params.input.lines,
      userId: params.userId,
      now: params.now,
    });

    await this.appendEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      taxNoteId: id,
      eventType: "TaxNoteCreated",
      eventPayload: JSON.stringify({
        taxNoteType: params.input.taxNoteType,
        originalDocumentType: params.input.originalDocumentType,
        originalDocumentId: params.input.originalDocumentId,
      }),
      userId: params.userId,
      now: params.now,
    });

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.input.organizationId,
      id,
    });
  }

  public async update(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    input: UpdateTaxNoteInput;
    userId: string | null;
    now: string;
  }): Promise<TaxNote> {
    const current = await this.getHeaderById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });

    this.ensure(
      current.status === "DRAFT",
      "Only draft Tax Notes can be updated.",
    );

    const totals = params.input.lines
      ? this.calculateTotals(params.input.lines)
      : null;

    await this.run(
      `
      UPDATE finance_tax_notes
      SET
        financial_year_id = COALESCE(?, financial_year_id),
        tax_note_date = COALESCE(?, tax_note_date),
        original_document_number = ?,
        original_document_date = ?,
        party_id = COALESCE(?, party_id),
        statutory_reason_code = COALESCE(?, statutory_reason_code),
        statutory_reason_description = ?,
        reference_number = ?,
        narration = ?,
        jurisdiction_code = COALESCE(?, jurisdiction_code),
        tax_regime_code = COALESCE(?, tax_regime_code),
        place_of_supply_code = ?,
        supply_type = ?,
        original_taxable_amount = COALESCE(?, original_taxable_amount),
        revised_taxable_amount = COALESCE(?, revised_taxable_amount),
        taxable_amount_difference = COALESCE(?, taxable_amount_difference),
        original_tax_amount = COALESCE(?, original_tax_amount),
        revised_tax_amount = COALESCE(?, revised_tax_amount),
        tax_amount_difference = COALESCE(?, tax_amount_difference),
        original_gross_amount = COALESCE(?, original_gross_amount),
        revised_gross_amount = COALESCE(?, revised_gross_amount),
        gross_amount_difference = COALESCE(?, gross_amount_difference),
        currency_code = COALESCE(?, currency_code),
        legislative_version_id = ?,
        determination_snapshot_id = ?,
        return_period_id = ?,
        return_period_code = ?,
        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status = 'DRAFT'
      `,
      [
        params.input.financialYearId ?? null,
        params.input.taxNoteDate ?? null,
        params.input.originalDocumentNumber ?? current.originalDocumentNumber,
        params.input.originalDocumentDate ?? current.originalDocumentDate,
        params.input.partyId ?? null,
        params.input.statutoryReasonCode ?? null,
        params.input.statutoryReasonDescription ??
          current.statutoryReasonDescription,
        params.input.referenceNumber ?? current.referenceNumber,
        params.input.narration ?? current.narration,
        params.input.jurisdictionCode ?? null,
        params.input.taxRegimeCode ?? null,
        params.input.placeOfSupplyCode ?? current.placeOfSupplyCode,
        params.input.supplyType ?? current.supplyType,
        totals?.originalTaxableAmount ?? null,
        totals?.revisedTaxableAmount ?? null,
        totals?.taxableAmountDifference ?? null,
        totals?.originalTaxAmount ?? null,
        totals?.revisedTaxAmount ?? null,
        totals?.taxAmountDifference ?? null,
        totals?.originalGrossAmount ?? null,
        totals?.revisedGrossAmount ?? null,
        totals?.grossAmountDifference ?? null,
        params.input.currencyCode ?? null,
        params.input.legislativeVersionId ??
          current.legislativeVersionId,
        params.input.determinationSnapshotId ??
          current.determinationSnapshotId,
        params.input.returnPeriodId ?? current.returnPeriodId,
        params.input.returnPeriodCode ?? current.returnPeriodCode,
        params.now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    if (params.input.lines) {
      await this.deleteLines({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        taxNoteId: params.id,
      });

      await this.replaceLines({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        taxNoteId: params.id,
        lines: params.input.lines,
        userId: params.userId,
        now: params.now,
      });
    }

    await this.appendEvent({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      taxNoteId: params.id,
      eventType: "TaxNoteUpdated",
      eventPayload: null,
      userId: params.userId,
      now: params.now,
    });

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });
  }

  public async getById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<TaxNote> {
    const header = await this.getHeaderById(params);

    const lines = await this.all<TaxNoteLineRowDb>(
      `
      SELECT *
      FROM finance_tax_note_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND tax_note_id = ?
      ORDER BY line_number ASC
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    const components = await this.all<TaxNoteTaxComponentRowDb>(
      `
      SELECT *
      FROM finance_tax_note_tax_components
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND tax_note_id = ?
      ORDER BY tax_note_line_id ASC, component_code ASC
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    const componentsByLine =
      new Map<string, TaxNoteTaxComponent[]>();

    for (const component of components) {
      const mapped =
        TaxNoteMapper.mapComponent(component);

      const current =
        componentsByLine.get(component.tax_note_line_id) ?? [];

      current.push(mapped);
      componentsByLine.set(component.tax_note_line_id, current);
    }

    return {
      ...header,
      lines: lines.map((line) =>
        TaxNoteMapper.mapLine(
          line,
          componentsByLine.get(line.id) ?? [],
        ),
      ),
    };
  }

  public async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    filters: TaxNoteListFilter;
  }): Promise<TaxNoteListItem[]> {
    const where = [
      "tenant_id = ?",
      "finance_tenant_id = ?",
      "organization_id = ?",
    ];

    const bindings: Array<string | number | null> = [
      params.tenantId,
      params.financeTenantId,
      params.organizationId,
    ];

    if (params.filters.financialYearId) {
      where.push("financial_year_id = ?");
      bindings.push(params.filters.financialYearId);
    }

    if (params.filters.taxNoteType) {
      where.push("tax_note_type = ?");
      bindings.push(params.filters.taxNoteType);
    }

    if (params.filters.status) {
      where.push("status = ?");
      bindings.push(params.filters.status);
    }

    if (params.filters.reportingStatus) {
      where.push("reporting_status = ?");
      bindings.push(params.filters.reportingStatus);
    }

    if (params.filters.partyId) {
      where.push("party_id = ?");
      bindings.push(params.filters.partyId);
    }

    if (params.filters.originalDocumentType) {
      where.push("original_document_type = ?");
      bindings.push(params.filters.originalDocumentType);
    }

    if (params.filters.originalDocumentId) {
      where.push("original_document_id = ?");
      bindings.push(params.filters.originalDocumentId);
    }

    if (params.filters.returnPeriodId) {
      where.push("return_period_id = ?");
      bindings.push(params.filters.returnPeriodId);
    }

    if (params.filters.fromDate) {
      where.push("tax_note_date >= ?");
      bindings.push(params.filters.fromDate);
    }

    if (params.filters.toDate) {
      where.push("tax_note_date <= ?");
      bindings.push(params.filters.toDate);
    }

    const rows = await this.all<TaxNoteRowDb>(
      `
      SELECT *
      FROM finance_tax_notes
      WHERE ${where.join(" AND ")}
      ORDER BY tax_note_date DESC, created_at DESC
      `,
      bindings,
    );

    return rows.map(TaxNoteMapper.mapListItem);
  }

  public async listEvents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    taxNoteId: string;
  }): Promise<TaxNoteEvent[]> {
    const rows = await this.all<TaxNoteEventRowDb>(
      `
      SELECT *
      FROM finance_tax_note_events
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND tax_note_id = ?
      ORDER BY created_at ASC
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.taxNoteId,
      ],
    );

    return rows.map(TaxNoteMapper.mapEvent);
  }

  public async appendEvent(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    taxNoteId: string;
    eventType: string;
    eventPayload: string | null;
    userId: string | null;
    now: string;
  }): Promise<void> {
    await this.run(
      `
      INSERT INTO finance_tax_note_events (
        id,
        tenant_id,
        finance_tenant_id,
        organization_id,
        tax_note_id,
        event_type,
        event_payload,
        created_at,
        created_by
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      [
        FinanceId.create("ftne"),
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.taxNoteId,
        params.eventType,
        params.eventPayload,
        params.now,
        params.userId,
      ],
    );
  }

  public async updateStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    fromStatuses: TaxNoteStatus[];
    toStatus: TaxNoteStatus;
    postingRequestId?: string | null;
    userId: string | null;
    now: string;
  }): Promise<TaxNote> {
    this.ensure(
      params.fromStatuses.length > 0,
      "At least one source Tax Note status is required.",
    );

    const placeholders =
      params.fromStatuses.map(() => "?").join(", ");

    const approved =
      params.toStatus === "APPROVED";

    const posted =
      params.toStatus === "POSTED";

    const cancelled =
      params.toStatus === "CANCELLED";

    await this.run(
      `
      UPDATE finance_tax_notes
      SET
        status = ?,
        posting_request_id = COALESCE(?, posting_request_id),
        approved_at = CASE WHEN ? = 1 THEN ? ELSE approved_at END,
        approved_by = CASE WHEN ? = 1 THEN ? ELSE approved_by END,
        posted_at = CASE WHEN ? = 1 THEN ? ELSE posted_at END,
        posted_by = CASE WHEN ? = 1 THEN ? ELSE posted_by END,
        cancelled_at = CASE WHEN ? = 1 THEN ? ELSE cancelled_at END,
        cancelled_by = CASE WHEN ? = 1 THEN ? ELSE cancelled_by END,
        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
        AND status IN (${placeholders})
      `,
      [
        params.toStatus,
        params.postingRequestId ?? null,
        approved ? 1 : 0,
        params.now,
        approved ? 1 : 0,
        params.userId,
        posted ? 1 : 0,
        params.now,
        posted ? 1 : 0,
        params.userId,
        cancelled ? 1 : 0,
        params.now,
        cancelled ? 1 : 0,
        params.userId,
        params.now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
        ...params.fromStatuses,
      ],
    );

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });
  }

  public async updateReportingStatus(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    reportingStatus:
      TaxNote["reportingStatus"];
    userId: string | null;
    now: string;
  }): Promise<TaxNote> {
    await this.run(
      `
      UPDATE finance_tax_notes
      SET
        reporting_status = ?,
        updated_at = ?,
        updated_by = ?
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      `,
      [
        params.reportingStatus,
        params.now,
        params.userId,
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    return this.getById({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      id: params.id,
    });
  }

  private async getHeaderById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
  }): Promise<Omit<TaxNote, "lines">> {
    const row = await this.first<TaxNoteRowDb>(
      `
      SELECT *
      FROM finance_tax_notes
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND id = ?
      LIMIT 1
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.id,
      ],
    );

    return TaxNoteMapper.mapHeader(
      this.ensureFound(
        row,
        "Tax Note not found.",
      ),
    );
  }

  private async replaceLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    taxNoteId: string;
    lines: CreateTaxNoteLineInput[];
    userId: string | null;
    now: string;
  }): Promise<void> {
    let lineNumber = 1;

    for (const line of params.lines) {
      const lineId = FinanceId.create("ftnl");

      const originalTaxableAmount =
        Number(line.originalTaxableAmount || 0);

      const revisedTaxableAmount =
        Number(line.revisedTaxableAmount || 0);

      const originalTaxAmount =
        Number(line.originalTaxAmount || 0);

      const revisedTaxAmount =
        Number(line.revisedTaxAmount || 0);

      const originalGrossAmount =
        Number(line.originalGrossAmount || 0);

      const revisedGrossAmount =
        Number(line.revisedGrossAmount || 0);

      await this.run(
        `
        INSERT INTO finance_tax_note_lines (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          tax_note_id,
          line_number,
          original_document_line_id,
          item_type,
          item_source_id,
          description,
          classification_system,
          classification_id,
          classification_code,
          classification_description,
          quantity,
          unit_code,
          original_unit_rate,
          revised_unit_rate,
          original_taxable_amount,
          revised_taxable_amount,
          taxable_amount_difference,
          original_tax_rate,
          revised_tax_rate,
          original_tax_amount,
          revised_tax_amount,
          tax_amount_difference,
          original_gross_amount,
          revised_gross_amount,
          gross_amount_difference,
          tax_treatment_code,
          tax_profile_id,
          reverse_charge_applicable,
          cess_applicable,
          revenue_or_expense_account_id,
          party_control_account_id,
          cgst_account_id,
          sgst_account_id,
          igst_account_id,
          cess_account_id,
          legislative_version_id,
          determination_snapshot_id,
          reporting_mapping_id,
          created_at,
          created_by,
          updated_at,
          updated_by
        )
        VALUES (
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?,
          ?, ?, ?,
          ?, ?, ?,
          ?, ?,
          ?, ?,
          ?, ?,
          ?, ?, ?, ?,
          ?, ?, ?,
          ?, ?,
          ?, ?
        )
        `,
        [
          lineId,
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.taxNoteId,
          lineNumber,
          line.originalDocumentLineId ?? null,
          line.itemType,
          line.itemSourceId ?? null,
          line.description,
          line.classificationSystem ?? null,
          line.classificationId ?? null,
          line.classificationCode ?? null,
          line.classificationDescription ?? null,
          Number(line.quantity ?? 1),
          line.unitCode ?? null,
          Number(line.originalUnitRate ?? 0),
          Number(line.revisedUnitRate ?? 0),
          originalTaxableAmount,
          revisedTaxableAmount,
          revisedTaxableAmount - originalTaxableAmount,
          Number(line.originalTaxRate ?? 0),
          Number(line.revisedTaxRate ?? 0),
          originalTaxAmount,
          revisedTaxAmount,
          revisedTaxAmount - originalTaxAmount,
          originalGrossAmount,
          revisedGrossAmount,
          revisedGrossAmount - originalGrossAmount,
          line.taxTreatmentCode ?? null,
          line.taxProfileId ?? null,
          line.reverseChargeApplicable ? 1 : 0,
          line.cessApplicable ? 1 : 0,
          line.revenueOrExpenseAccountId ?? null,
          line.partyControlAccountId ?? null,
          line.cgstAccountId ?? null,
          line.sgstAccountId ?? null,
          line.igstAccountId ?? null,
          line.cessAccountId ?? null,
          line.legislativeVersionId ?? null,
          line.determinationSnapshotId ?? null,
          line.reportingMappingId ?? null,
          params.now,
          params.userId,
          params.now,
          params.userId,
        ],
      );

      await this.insertComponents({
        tenantId: params.tenantId,
        financeTenantId: params.financeTenantId,
        organizationId: params.organizationId,
        taxNoteId: params.taxNoteId,
        taxNoteLineId: lineId,
        components: line.taxComponents ?? [],
        userId: params.userId,
        now: params.now,
      });

      lineNumber += 1;
    }
  }

  private async insertComponents(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    taxNoteId: string;
    taxNoteLineId: string;
    components: CreateTaxNoteTaxComponentInput[];
    userId: string | null;
    now: string;
  }): Promise<void> {
    for (const component of params.components) {
      const originalAmount =
        Number(component.originalAmount ?? 0);

      const revisedAmount =
        Number(component.revisedAmount ?? 0);

      await this.run(
        `
        INSERT INTO finance_tax_note_tax_components (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          tax_note_id,
          tax_note_line_id,
          component_code,
          original_rate,
          revised_rate,
          original_amount,
          revised_amount,
          amount_difference,
          tax_account_id,
          created_at,
          created_by
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          FinanceId.create("ftnc"),
          params.tenantId,
          params.financeTenantId,
          params.organizationId,
          params.taxNoteId,
          params.taxNoteLineId,
          component.componentCode,
          Number(component.originalRate ?? 0),
          Number(component.revisedRate ?? 0),
          originalAmount,
          revisedAmount,
          revisedAmount - originalAmount,
          component.taxAccountId ?? null,
          params.now,
          params.userId,
        ],
      );
    }
  }

  private async deleteLines(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    taxNoteId: string;
  }): Promise<void> {
    await this.run(
      `
      DELETE FROM finance_tax_note_tax_components
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND tax_note_id = ?
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.taxNoteId,
      ],
    );

    await this.run(
      `
      DELETE FROM finance_tax_note_lines
      WHERE tenant_id = ?
        AND finance_tenant_id = ?
        AND organization_id = ?
        AND tax_note_id = ?
      `,
      [
        params.tenantId,
        params.financeTenantId,
        params.organizationId,
        params.taxNoteId,
      ],
    );
  }

  private calculateTotals(
    lines: CreateTaxNoteLineInput[],
  ): TaxNoteTotals {
    return lines.reduce<TaxNoteTotals>(
      (totals, line) => {
        totals.originalTaxableAmount +=
          Number(line.originalTaxableAmount || 0);

        totals.revisedTaxableAmount +=
          Number(line.revisedTaxableAmount || 0);

        totals.originalTaxAmount +=
          Number(line.originalTaxAmount || 0);

        totals.revisedTaxAmount +=
          Number(line.revisedTaxAmount || 0);

        totals.originalGrossAmount +=
          Number(line.originalGrossAmount || 0);

        totals.revisedGrossAmount +=
          Number(line.revisedGrossAmount || 0);

        totals.taxableAmountDifference =
          totals.revisedTaxableAmount -
          totals.originalTaxableAmount;

        totals.taxAmountDifference =
          totals.revisedTaxAmount -
          totals.originalTaxAmount;

        totals.grossAmountDifference =
          totals.revisedGrossAmount -
          totals.originalGrossAmount;

        return totals;
      },
      {
        originalTaxableAmount: 0,
        revisedTaxableAmount: 0,
        taxableAmountDifference: 0,
        originalTaxAmount: 0,
        revisedTaxAmount: 0,
        taxAmountDifference: 0,
        originalGrossAmount: 0,
        revisedGrossAmount: 0,
        grossAmountDifference: 0,
      },
    );
  }
}
