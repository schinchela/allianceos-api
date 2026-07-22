import type { ComplianceCalculationInput } from "../../compliance-engine/entities";
import type { BusinessDecisionInput } from "../../decision-engine/entities";
import type { RaiseObligationInput } from "../../obligation-engine/entities";
import { ACCOUNT_RESOLUTION_PURPOSE } from "../../transaction-foundation/entities/accountResolutionPurpose.constants";
import { ReferenceResolutionService } from "../../transaction-foundation/services/referenceResolution.service";
import { TransactionImpactPreviewService } from "../../transaction-foundation/services/transactionImpactPreview.service";
import { TransactionStatutoryPreviewService } from "../../transaction-foundation/services/transactionStatutoryPreview.service";
import { TransactionStatutorySnapshotService } from "../../transaction-foundation/services/transactionStatutorySnapshot.service";
import type { SalesInvoice, SalesInvoiceLine } from "../entities";

import {
  SalesInvoiceTaxDeterminationService,
} from "../services/salesInvoiceTaxDetermination.service";
import {
  SalesGstRegistrationResolutionService,
} from "../services/salesGstRegistrationResolution.service";

export class SalesInvoicePipelineBuilder {
  private readonly references: ReferenceResolutionService;
  private readonly previews: TransactionImpactPreviewService;
  private readonly statutoryPreviews:
    TransactionStatutoryPreviewService;

  private readonly statutorySnapshots:
    TransactionStatutorySnapshotService;

  private readonly gstRegistrations:
    SalesGstRegistrationResolutionService;

  public constructor(db: D1Database) {
    this.references = new ReferenceResolutionService(db);
    this.previews = new TransactionImpactPreviewService(db);
    this.statutoryPreviews =
      new TransactionStatutoryPreviewService(
        db,
      );

    this.statutorySnapshots =
      new TransactionStatutorySnapshotService(
        db,
      );

    this.gstRegistrations =
      new SalesGstRegistrationResolutionService(
        db,
      );
  }

  private buildDecision(invoice: SalesInvoice): BusinessDecisionInput {
    return {
      organizationId: invoice.organizationId, financialYearId: invoice.financialYearId,
      eventType: "SALES_INVOICE_POSTED", sourceEngine: "sales-engine",
      sourceDocumentType: "SALES_INVOICE", sourceDocumentId: invoice.id,
      partyId: invoice.customerId, documentDate: invoice.invoiceDate,
      grossAmount: invoice.totalAmount, taxAmount: invoice.totalTaxAmount,
      netAmount: invoice.netAmount,
      metadata: { tenantId: invoice.tenantId, financeTenantId: invoice.financeTenantId,
        invoiceNumber: invoice.invoiceNumber, billingMode: invoice.billingMode,
        lineCount: invoice.lines?.length ?? 0 },
    };
  }

  buildObligation(payload: Record<string, unknown>): RaiseObligationInput {
    return {
      organizationId: String(payload.organizationId), financialYearId: String(payload.financialYearId),
      ownerEngine: String(payload.ownerEngine), ownerDocumentType: String(payload.ownerDocumentType),
      ownerDocumentId: String(payload.ownerDocumentId), sourceEngine: String(payload.sourceEngine),
      sourceDocumentType: String(payload.sourceDocumentType), sourceDocumentId: String(payload.sourceDocumentId),
      obligationType: "RECEIVABLE", partyId: payload.partyId ? String(payload.partyId) : undefined,
      accountId: payload.accountId ? String(payload.accountId) : undefined,
      documentDate: String(payload.documentDate), dueDate: payload.dueDate ? String(payload.dueDate) : undefined,
      currencyCode: payload.currencyCode ? String(payload.currencyCode) : "INR",
      exchangeRate: payload.exchangeRate ? Number(payload.exchangeRate) : 1,
      originalAmount: Number(payload.originalAmount),
      metadata: typeof payload.metadata === "object" && payload.metadata !== null ? payload.metadata as Record<string, unknown> : undefined,
    };
  }

  public async resolvePostingPlan(invoice: SalesInvoice) {
    const receivable = await this.references.resolveConfiguredAccount(
      invoice.tenantId,
      invoice.organizationId,
      {
        purpose: ACCOUNT_RESOLUTION_PURPOSE.RECEIVABLE_CONTROL,
        partyId: invoice.customerId,
        explicitAccountId: null,
        settlementAccountId: null,
      },
    );

    const lines = [] as Array<{
      accountId: string;
      partyId: string | null;
      debit: number;
      credit: number;
      lineNarration: string;
      sourceLineId: string | null;
      sequenceNumber: number;
      source: string;
      sourceLabel: string;
    }>;

    lines.push({
      accountId: receivable.account.value,
      partyId: invoice.customerId,
      debit: invoice.netAmount,
      credit: 0,
      lineNarration: "Customer receivable",
      sourceLineId: null,
      sequenceNumber: 10,
      source: receivable.source,
      sourceLabel: receivable.sourceLabel,
    });

    const snapshot = this.parseTaxSnapshot(invoice.taxProfileSnapshot);
    const snapshotByLineNumber = new Map(
      snapshot.lines.map((line) => [line.lineNumber, line]),
    );
    let sequence = 20;

    for (const line of invoice.lines ?? []) {
      const revenue = await this.references.resolveConfiguredAccount(
        invoice.tenantId,
        invoice.organizationId,
        {
          purpose: ACCOUNT_RESOLUTION_PURPOSE.SALES_REVENUE,
          partyId: null,
          explicitAccountId: line.revenueAccountId,
          settlementAccountId: null,
        },
      );

      lines.push({
        accountId: revenue.account.value,
        partyId: null,
        debit: 0,
        credit: line.amount,
        lineNarration: line.description || "Sales revenue",
        sourceLineId: line.id,
        sequenceNumber: sequence,
        source: revenue.source,
        sourceLabel: revenue.sourceLabel,
      });
      sequence += 10;

      if (line.taxAmount <= 0) continue;

      const statutoryLine = snapshotByLineNumber.get(line.lineNumber);
      if (!statutoryLine) {
        throw new Error(`Tax component snapshot is missing for sales invoice line ${line.lineNumber}.`);
      }

      const componentRates = this.componentRatesForSupply(snapshot.supplyType, statutoryLine.components);
      const componentAmounts = this.allocateComponentAmounts(line.amount, line.taxAmount, componentRates);

      for (const component of componentAmounts) {
        const explicitAccountId = this.componentAccountId(line, component.componentCode) ?? line.taxAccountId ?? null;
        const purpose = this.componentPurpose(component.componentCode);
        const resolved = await this.references.resolveConfiguredAccount(
          invoice.tenantId,
          invoice.organizationId,
          {
            purpose,
            partyId: null,
            explicitAccountId,
            settlementAccountId: null,
          },
        );

        lines.push({
          accountId: resolved.account.value,
          partyId: null,
          debit: 0,
          credit: component.amount,
          lineNarration: `Output ${component.componentCode}`,
          sourceLineId: line.id,
          sequenceNumber: sequence,
          source: resolved.source,
          sourceLabel: resolved.sourceLabel,
        });
        sequence += 10;
      }
    }

    return { receivable, lines };
  }

  private parseTaxSnapshot(value: string | null | undefined): {
    supplyType: "INTRA_STATE" | "INTER_STATE" | "UNION_TERRITORY";
    lines: Array<{
      lineNumber: number;
      totalRate: number;
      components: Array<{ componentCode: string; rate: number | null }>;
    }>;
  } {
    if (!value) throw new Error("Sales invoice tax profile snapshot is required for component posting.");
    let parsed: unknown;
    try { parsed = JSON.parse(value); } catch { throw new Error("Sales invoice tax profile snapshot is invalid JSON."); }
    if (!parsed || typeof parsed !== "object") throw new Error("Sales invoice tax profile snapshot is invalid.");
    const snapshot = parsed as Record<string, unknown>;
    if (!["INTRA_STATE", "INTER_STATE", "UNION_TERRITORY"].includes(String(snapshot.supplyType))) {
      throw new Error("Sales invoice tax profile snapshot has an invalid supply type.");
    }
    if (!Array.isArray(snapshot.lines)) throw new Error("Sales invoice tax profile snapshot has no component lines.");
    return snapshot as ReturnType<SalesInvoicePipelineBuilder["parseTaxSnapshot"]>;
  }

  private componentRatesForSupply(
    supplyType: "INTRA_STATE" | "INTER_STATE" | "UNION_TERRITORY",
    components: Array<{ componentCode: string; rate: number | null }>,
  ) {
    const allowed = supplyType === "INTER_STATE"
      ? new Set(["IGST", "CESS"])
      : supplyType === "UNION_TERRITORY"
        ? new Set(["CGST", "UTGST", "CESS"])
        : new Set(["CGST", "SGST", "CESS"]);
    const selected = components.filter((component) => allowed.has(component.componentCode) && (component.rate ?? 0) > 0);
    if (selected.length === 0) throw new Error(`No GST components are available for ${supplyType.toLowerCase().replaceAll("_", " ")} supply.`);
    return selected as Array<{ componentCode: "CGST" | "SGST" | "IGST" | "UTGST" | "CESS"; rate: number }>;
  }

  private allocateComponentAmounts(
    taxableAmount: number,
    expectedTaxAmount: number,
    components: Array<{ componentCode: "CGST" | "SGST" | "IGST" | "UTGST" | "CESS"; rate: number }>,
  ) {
    const rounded = components.map((component) => ({
      ...component,
      amount: Math.round(taxableAmount * component.rate) / 100,
    }));
    const currentTotal = rounded.reduce((sum, component) => sum + component.amount, 0);
    const difference = Math.round((expectedTaxAmount - currentTotal) * 100) / 100;
    if (rounded.length > 0 && difference !== 0) rounded[rounded.length - 1]!.amount = Math.round((rounded[rounded.length - 1]!.amount + difference) * 100) / 100;
    const reconciled = Math.round(rounded.reduce((sum, component) => sum + component.amount, 0) * 100) / 100;
    if (Math.abs(reconciled - expectedTaxAmount) > 0.000001) throw new Error("GST component amounts do not reconcile to the sales invoice line tax amount.");
    return rounded;
  }

  private componentPurpose(componentCode: "CGST" | "SGST" | "IGST" | "UTGST" | "CESS") {
    return {
      CGST: ACCOUNT_RESOLUTION_PURPOSE.OUTPUT_CGST,
      SGST: ACCOUNT_RESOLUTION_PURPOSE.OUTPUT_SGST,
      IGST: ACCOUNT_RESOLUTION_PURPOSE.OUTPUT_IGST,
      UTGST: ACCOUNT_RESOLUTION_PURPOSE.OUTPUT_UTGST,
      CESS: ACCOUNT_RESOLUTION_PURPOSE.OUTPUT_CESS,
    }[componentCode];
  }

  private componentAccountId(line: SalesInvoiceLine, componentCode: "CGST" | "SGST" | "IGST" | "UTGST" | "CESS") {
    return {
      CGST: line.outputCgstAccountId,
      SGST: line.outputSgstAccountId,
      IGST: line.outputIgstAccountId,
      UTGST: line.outputUtgstAccountId,
      CESS: line.outputCessAccountId,
    }[componentCode] ?? null;
  }

  private async buildPostingRequest(invoice: SalesInvoice, userId?: string | null) {
    const plan = await this.resolvePostingPlan(invoice);
    return {
      tenantId: invoice.tenantId, financeTenantId: invoice.financeTenantId, organizationId: invoice.organizationId,
      sourceEngine: "FINANCE" as const, sourceType: "SALES_INVOICE" as const, sourceId: invoice.id,
      postingDate: invoice.invoiceDate, financialYearId: invoice.financialYearId, accountingPeriodId: null,
      referenceNumber: invoice.invoiceNumber ?? null, narration: invoice.narration ?? "Sales Invoice",
      userId: userId ?? null,
      lines: plan.lines.map(({source, sourceLabel, ...line}) => line),
    };
  }

  public async preview(
    invoice: SalesInvoice,
  ) {
    const plan =
      await this.resolvePostingPlan(
        invoice,
      );

    const impactPreview =
      await this.previews.preview(
        invoice.tenantId,
        invoice.organizationId,
        {
          documentType:
            "SALES_INVOICE",
          currencyCode: "INR",
          grossAmount:
            invoice.totalAmount,
          taxableAmount:
            invoice.netAmount -
            invoice.totalTaxAmount,
          taxAmount:
            invoice.totalTaxAmount,
          netAmount:
            invoice.netAmount,
          outstandingAmount:
            invoice.netAmount,
          ledgerLines:
            plan.lines.map(
              (line) => ({
                accountId:
                  line.accountId,
                partyId:
                  line.partyId,
                debitAmount:
                  line.debit,
                creditAmount:
                  line.credit,
                narration:
                  line.lineNarration,
                source:
                  line.source as any,
                sourceLabel:
                  line.sourceLabel,
              }),
            ),
          partyMovements: [
            {
              partyId:
                invoice.customerId,
              movementAmount:
                invoice.netAmount,
            },
          ],
        },
      );

    const trustedSnapshot =
      SalesInvoiceTaxDeterminationService
        .parseSnapshot(
          invoice
            .taxProfileSnapshot,
        );

    if (!trustedSnapshot) {
      throw new Error(
        "A valid determined GST snapshot is required for sales invoice preview.",
      );
    }

    const statutoryPreview =
      this.statutoryPreviews
        .previewFromTrustedSnapshot(
          {
            documentType:
              "SALES_INVOICE",
            documentId:
              invoice.id,
            transactionDate:
              invoice.invoiceDate,
            lawVersion:
              "2017",
            lines: (
              invoice.lines ?? []
            ).map(
              (line) => ({
                lineId:
                  line.id,
                lineNumber:
                  line.lineNumber,
                itemType:
                  line.itemType,
                description:
                  line.description,
                classificationCode:
                  line.hsnSacCode ??
                  null,
                reverseChargeApplicable:
                  false,
                conditionContext: {
                  customerId:
                    invoice
                      .customerId,
                  billingMode:
                    invoice
                      .billingMode,
                },
              }),
            ),
          },
          trustedSnapshot,
        );

    const statutoryWarnings =
      statutoryPreview.lines.flatMap(
        (line) =>
          line.warnings.map(
            (message) => ({
              code:
                "STATUTORY_DETERMINATION",
              message:
                `Line ${line.lineNumber}: ${message}`,
              severity:
                line.status ===
                  "FAILED" ||
                line.status ===
                  "MANUAL_REVIEW"
                  ? "BLOCKING" as const
                  : "WARNING" as const,
            }),
          ),
      );

    return {
      ...impactPreview,
      warnings: [
        ...impactPreview.warnings,
        ...statutoryWarnings,
      ],
      statutoryPreview,
    };
  }

  private async buildIndirectTax(
    invoice: SalesInvoice,
  ): Promise<ComplianceCalculationInput> {
    const registrationContext =
      await this.gstRegistrations
        .resolve({
          tenantId:
            invoice.tenantId,
          financeTenantId:
            invoice.financeTenantId,
          organizationId:
            invoice.organizationId,
          customerId:
            invoice.customerId,
        });

    const applicableLines =
      (invoice.lines ?? []).filter(
        (line) =>
          line.itemType === "GOODS" ||
          line.itemType === "SERVICE",
      );

    const snapshots =
      await this.statutorySnapshots
        .requireCompleteActiveSnapshots({
          tenantId:
            invoice.tenantId,
          financeTenantId:
            invoice.financeTenantId,
          organizationId:
            invoice.organizationId,
          documentType:
            "SALES_INVOICE",
          documentId:
            invoice.id,
          applicableLineIds:
            applicableLines.map(
              (line) => line.id,
            ),
        });

    const snapshotByLineId =
      new Map(
        snapshots.map(
          (snapshot) => [
            snapshot.documentLineId,
            snapshot,
          ],
        ),
      );

    const salesTaxSnapshot =
      SalesInvoiceTaxDeterminationService
        .parseSnapshot(
          invoice
            .taxProfileSnapshot,
        );

    if (!salesTaxSnapshot) {
      throw new Error(
        "A valid determined Sales GST snapshot is required for the indirect-tax pipeline.",
      );
    }

    return {
      context: {
        tenantId:
          invoice.tenantId,
        financeTenantId:
          invoice.financeTenantId,
        organizationId:
          invoice.organizationId,
        financialYearId:
          invoice.financialYearId,
        countryCode: "IN",
        lawCode: "INDIA_GST",
        lawVersion: "2017",
        transactionDate:
          invoice.invoiceDate,
      },
      domain: "INDIRECT_TAX",
      transactionType: "SALES",
      taxDirection: "OUTPUT",
      supplier: {
        partyId:
          registrationContext
            .supplier.partyId,
        partyType: "OTHER",
        taxRegistrationNumber:
          registrationContext
            .supplier.gstin,
        stateCode:
          registrationContext
            .supplier.stateCode,
        countryCode:
          registrationContext
            .supplier.countryCode,
        isRegistered:
          registrationContext
            .supplier.isRegistered,
      },
      recipient: {
        partyId:
          invoice.customerId,
        partyType: "CUSTOMER",
        taxRegistrationNumber:
          registrationContext
            .recipient.gstin,
        stateCode:
          registrationContext
            .recipient.stateCode,
        countryCode:
          registrationContext
            .recipient.countryCode,
        isRegistered:
          registrationContext
            .recipient.isRegistered,
      },
      sourceStateCode:
        registrationContext
          .supplier.stateCode,
      destinationStateCode:
        registrationContext
          .recipient.stateCode,
      placeOfSupplyStateCode:
        registrationContext
          .recipient.stateCode,
      currencyCode: "INR",
      exchangeRate: 1,
      lines: applicableLines.map(
        (line) => {
          const snapshot =
            snapshotByLineId.get(
              line.id,
            );

          if (!snapshot) {
            throw new Error(
              `Active statutory snapshot is missing for sales invoice line '${line.id}'.`,
            );
          }

          if (
            snapshot.transactionDate !==
            invoice.invoiceDate
          ) {
            throw new Error(
              `Statutory snapshot transaction date does not match sales invoice line '${line.id}'.`,
            );
          }

          if (
            snapshot.requestedClassificationCode !==
            (line.hsnSacCode ?? "")
          ) {
            throw new Error(
              `Statutory snapshot classification does not match sales invoice line '${line.id}'.`,
            );
          }

          if (
            Math.abs(
              snapshot.totalGstRate -
              line.taxRate,
            ) > 0.000001
          ) {
            throw new Error(
              `Statutory snapshot GST rate does not match sales invoice line '${line.id}'.`,
            );
          }

          return {
            lineId: line.id,
            itemType:
              line.itemType ===
              "SERVICE"
                ? "SERVICES" as const
                : "GOODS" as const,
            description:
              line.description,
            hsnOrSac:
              snapshot
                .resolvedClassificationCode,
            quantity:
              line.quantity,
            unitPrice:
              line.rate,
            taxableAmount:
              line.amount,
            taxRate:
              snapshot.totalGstRate,
            taxTreatment:
              snapshot.taxability ===
                "EXEMPT"
                ? "EXEMPT" as const
                : snapshot.taxability ===
                    "ZERO_RATED"
                  ? "ZERO_RATED" as const
                  : snapshot.taxability ===
                      "NON_GST"
                    ? "NON_TAXABLE" as const
                    : "TAXABLE" as const,
            metadata: {
              statutorySnapshotId:
                snapshot.id,
              statutoryDeterminationHash:
                snapshot.determinationHash,
              requestedClassificationCode:
                snapshot
                  .requestedClassificationCode,
              resolvedClassificationId:
                snapshot
                  .resolvedClassificationId,
              resolvedClassificationCode:
                snapshot
                  .resolvedClassificationCode,
              selectedRateId:
                snapshot.selectedRateId,
              cgstRate:
                snapshot.cgstRate,
              sgstRate:
                snapshot.sgstRate,
              igstRate:
                snapshot.igstRate,
              utgstRate:
                snapshot.utgstRate,
              cessRate:
                snapshot.cessRate,
              cessAmount:
                snapshot.cessAmount,
              reverseChargeApplicable:
                snapshot
                  .reverseChargeApplicable,
              notificationNumber:
                snapshot
                  .notificationNumber,
              notificationDate:
                snapshot
                  .notificationDate,
              notificationSerialNumber:
                snapshot
                  .notificationSerialNumber,
            },
          };
        },
      ),
      metadata: {
        sourceEngine:
          "sales-engine",
        sourceDocumentType:
          "SALES_INVOICE",
        sourceDocumentId:
          invoice.id,
        invoiceNumber:
          invoice.invoiceNumber ??
          null,
        invoiceDate:
          invoice.invoiceDate,
        documentType:
          "TAX_INVOICE",
        trustedStatutoryDetermination:
          true,
        trustedSupplyType:
          salesTaxSnapshot
            .supplyType,
        supplierRegistrationSource:
          registrationContext
            .supplier.source,
        supplierBranchId:
          registrationContext
            .supplier.branchId,
        supplierGstin:
          registrationContext
            .supplier.gstin,
        supplierStateCode:
          registrationContext
            .supplier.stateCode,
        recipientRegistrationSource:
          registrationContext
            .recipient.source,
        recipientGstin:
          registrationContext
            .recipient.gstin,
        recipientStateCode:
          registrationContext
            .recipient.stateCode,
        recipientRegistered:
          registrationContext
            .recipient.isRegistered,
        statutorySnapshotCount:
          snapshots.length,
        statutorySnapshotIds:
          snapshots.map(
            (snapshot) =>
              snapshot.id,
          ),
      },
    };
  }

  buildReportingPosting(invoice:SalesInvoice,postingRequestId:string,taxDetermination:{reporting:unknown},userId?:string|null){
    return {context:{tenantId:invoice.tenantId,financeTenantId:invoice.financeTenantId,organizationId:invoice.organizationId,
      financialYearId:invoice.financialYearId,userId:userId??null},source:{postingRequestId,ledgerEntryId:null,sourceEngine:"sales-engine",
      sourceDocumentType:"SALES_INVOICE",sourceDocumentId:invoice.id,sourceLineId:null,transactionDate:invoice.invoiceDate,
      partyId:invoice.customerId,partyType:"CUSTOMER",partyRole:"CUSTOMER"},mapping:taxDetermination.reporting as any,
      metadata:{invoiceNumber:invoice.invoiceNumber??null}};
  }

  async buildPipelinePayloads(
    invoice: SalesInvoice,
    userId?: string | null,
  ) {
    return {
      decision:
        this.buildDecision(
          invoice,
        ),
      obligation: null,
      directTax: null,
      indirectTax:
        await this.buildIndirectTax(
          invoice,
        ),
      posting:
        await this.buildPostingRequest(
          invoice,
          userId,
        ),
      reporting: null,
      ledger: null,
    };
  }
}
