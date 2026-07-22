import { randomUUID } from "crypto";

import {
  BaseFinanceRepository,
  type FinanceD1Database,
} from "../../shared/base/BaseFinanceRepository";

import type {
  CreateReportingRowsInput,
  ReportingPostingDirectTaxContext,
} from "../entities";

function firstString(
  values: unknown[],
): string | null {
  for (const value of values) {
    if (
      typeof value === "string" &&
      value.trim().length > 0
    ) {
      return value.trim();
    }
  }

  return null;
}

function isRecord(
  value: unknown,
): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function fromDirectTaxMetadata(
  metadata: Record<string, unknown> | undefined,
): ReportingPostingDirectTaxContext {
  const directTax =
    isRecord(metadata?.directTax)
      ? metadata.directTax
      : {};

  const withholding =
    Array.isArray(directTax.withholding)
      ? directTax.withholding
      : [];

  const collection =
    Array.isArray(directTax.collection)
      ? directTax.collection
      : [];

  const challans =
    Array.isArray(directTax.challans)
      ? directTax.challans
      : [];

  const returns =
    Array.isArray(directTax.returns)
      ? directTax.returns
      : [];

  const certificates =
    Array.isArray(directTax.certificates)
      ? directTax.certificates
      : [];

  const firstWithholding =
    withholding.find(isRecord);

  const firstCollection =
    collection.find(isRecord);

  const firstChallan =
    challans.find(isRecord);

  const firstReturn =
    returns.find(isRecord);

  const firstCertificate =
    certificates.find(isRecord);

  return {
    directTaxCode: firstString([
      firstWithholding?.paymentNatureCode,
      firstCollection?.collectionType,
      firstChallan?.paymentNatureCode,
    ]),
    challanCode: firstString([
      firstChallan?.challanCode,
    ]),
    returnCode: firstString([
      firstReturn?.formCode,
      firstReturn?.returnType,
    ]),
    certificateNumber: firstString([
      firstCertificate?.certificateNumber,
    ]),
    sectionReference: firstString([
      firstWithholding?.sectionReference,
      firstCollection?.sectionReference,
      firstChallan?.sectionReference,
      firstReturn?.sectionReference,
    ]),
    legacySectionReference: firstString([
      firstWithholding?.legacySectionReference,
      firstCollection?.legacySectionReference,
      firstChallan?.legacySectionReference,
      firstReturn?.legacySectionReference,
    ]),
  };
}

function buildDirectTaxContext(
  input: CreateReportingRowsInput,
): ReportingPostingDirectTaxContext {
  const inferred =
    fromDirectTaxMetadata(input.metadata);

  return {
    directTaxCode:
      input.directTax?.directTaxCode ??
      inferred.directTaxCode ??
      null,
    challanCode:
      input.directTax?.challanCode ??
      inferred.challanCode ??
      null,
    returnCode:
      input.directTax?.returnCode ??
      inferred.returnCode ??
      null,
    certificateNumber:
      input.directTax?.certificateNumber ??
      inferred.certificateNumber ??
      null,
    sectionReference:
      input.directTax?.sectionReference ??
      inferred.sectionReference ??
      null,
    legacySectionReference:
      input.directTax?.legacySectionReference ??
      inferred.legacySectionReference ??
      null,
  };
}

export class ReportingPostingRepository extends BaseFinanceRepository {
  constructor(db: FinanceD1Database) {
    super(db);
  }

  async createRows(
    input: CreateReportingRowsInput,
  ): Promise<number> {
    let rowsCreated = 0;

    const directTax =
      buildDirectTaxContext(input);

    for (const mapping of input.mapping.mappings) {
      await this.run(
        `
        INSERT INTO finance_reporting_rows (
          id,
          tenant_id,
          finance_tenant_id,
          organization_id,
          financial_year_id,
          posting_request_id,
          ledger_entry_id,
          source_engine,
          source_document_type,
          source_document_id,
          source_line_id,
          country_code,
          law_code,
          law_version,
          report_code,
          report_name,
          schedule_code,
          schedule_name,
          bucket_code,
          bucket_name,
          line_code,
          line_name,
          direction,
          taxable_value,
          igst_amount,
          cgst_amount,
          sgst_amount,
          utgst_amount,
          cess_amount,
          total_tax_amount,
          gross_amount,
          transaction_date,
          party_id,
          party_type,
          party_role,
          direct_tax_code,
          challan_code,
          return_code,
          certificate_number,
          section_reference,
          legacy_section_reference,
          metadata_json,
          created_at,
          created_by
        )
        VALUES (
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
          ?, ?, ?, ?
        )
        `,
        [
          randomUUID(),

          input.context.tenantId,
          input.context.financeTenantId,
          input.context.organizationId,
          input.context.financialYearId,

          input.source.postingRequestId ?? null,
          input.source.ledgerEntryId ?? null,
          input.source.sourceEngine ?? null,
          input.source.sourceDocumentType ?? null,
          input.source.sourceDocumentId ?? null,
          input.source.sourceLineId ?? null,

          input.mapping.countryCode,
          input.mapping.lawCode,
          input.mapping.lawVersion,

          mapping.reportCode,
          mapping.reportName,
          mapping.scheduleCode,
          mapping.scheduleName,
          mapping.bucketCode ?? null,
          mapping.bucketName ?? null,
          mapping.lineCode,
          mapping.lineName,

          mapping.direction,

          mapping.amount.taxableValue,
          mapping.amount.igstAmount,
          mapping.amount.cgstAmount,
          mapping.amount.sgstAmount,
          mapping.amount.utgstAmount,
          mapping.amount.cessAmount,
          mapping.amount.totalTaxAmount,
          mapping.amount.grossAmount,

          input.source.transactionDate,

          input.source.partyId ?? null,
          input.source.partyType ?? null,
          input.source.partyRole ?? null,

          directTax.directTaxCode ?? null,
          directTax.challanCode ?? null,
          directTax.returnCode ?? null,
          directTax.certificateNumber ?? null,
          directTax.sectionReference ?? null,
          directTax.legacySectionReference ?? null,

          JSON.stringify({
            mapping: mapping.metadata,
            input: input.metadata ?? {},
            directTax,
          }),

          new Date().toISOString(),
          input.context.userId ?? null,
        ],
      );

      rowsCreated++;
    }

    return rowsCreated;
  }
}