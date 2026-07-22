
import {
  SalesInvoiceRules,
  type SalesInvoiceTransition,
} from "../business-rules";
import type { CreateSalesInvoiceInput, UpdateSalesInvoiceInput, SalesInvoice } from "../entities";
import { SalesInvoiceRepository } from "../repositories";
import { SalesInvoiceValidator } from "../validators";

import type {
  FinanceVoucherExecutionResult,
} from "../../voucher-framework";

import {
  financeVoucherPipelineService,
} from "../../voucher-framework";

import {
  SalesInvoicePipelineBuilder,
} from "../builders";

import {
  TransactionStatutoryPreviewService,
  TransactionStatutorySnapshotService,
} from "../../transaction-foundation";
import {
  SalesInvoiceTaxDeterminationService,
} from "./salesInvoiceTaxDetermination.service";
import {
  NumberSeriesService,
} from "../../number-series";
import { PostingService } from "../../posting-engine/services/posting.service";
import { PostingRepository } from "../../posting-engine/repositories/posting.repository";

export class SalesInvoiceService {

  private readonly pipelineBuilder: SalesInvoicePipelineBuilder;

  private readonly invoiceRepository: SalesInvoiceRepository;

  private readonly statutoryPreviewService:
    TransactionStatutoryPreviewService;

  private readonly statutorySnapshotService:
    TransactionStatutorySnapshotService;

  private readonly taxDeterminationService:
    SalesInvoiceTaxDeterminationService;

  private readonly numberSeriesService:
    NumberSeriesService;

  constructor(private readonly db: D1Database) {
    this.invoiceRepository = new SalesInvoiceRepository(db);
    this.pipelineBuilder = new SalesInvoicePipelineBuilder(db);
    this.statutoryPreviewService =
      new TransactionStatutoryPreviewService(
        db,
      );
    this.statutorySnapshotService =
      new TransactionStatutorySnapshotService(
        db,
      );
    this.taxDeterminationService =
      new SalesInvoiceTaxDeterminationService(
        db,
      );

    this.numberSeriesService =
      new NumberSeriesService(
        db,
      );
  }

  async create(input: CreateSalesInvoiceInput): Promise<SalesInvoice> {
    const validationErrors = SalesInvoiceValidator.validateCreate(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(" "));
    }

    const ruleErrors = SalesInvoiceRules.evaluateCreate(input);

    if (ruleErrors.length > 0) {
      throw new Error(ruleErrors.join(" "));
    }

    const determined =
      await this.taxDeterminationService
        .determineCreateInput(input);

    return this.invoiceRepository.create(
      determined.input,
    );
  }

  async updateDraft(input: UpdateSalesInvoiceInput): Promise<SalesInvoice> {
    const validationErrors = SalesInvoiceValidator.validateCreate(input);
    if (validationErrors.length > 0) throw new Error(validationErrors.join(" "));
    const ruleErrors = SalesInvoiceRules.evaluateCreate(input);
    if (ruleErrors.length > 0) throw new Error(ruleErrors.join(" "));
    const determined = await this.taxDeterminationService.determineCreateInput(input);
    return this.invoiceRepository.updateDraft({
      ...determined.input,
      salesInvoiceId: input.salesInvoiceId,
      expectedVersion: input.expectedVersion,
      updatedBy: input.updatedBy ?? null,
    });
  }

  async previewCreateTax(
    input: CreateSalesInvoiceInput,
  ) {
    const validationErrors =
      SalesInvoiceValidator.validateCreate(
        input,
      );

    if (
      validationErrors.length > 0
    ) {
      throw new Error(
        validationErrors.join(" "),
      );
    }

    const ruleErrors =
      SalesInvoiceRules.evaluateCreate(
        input,
      );

    if (ruleErrors.length > 0) {
      throw new Error(
        ruleErrors.join(" "),
      );
    }

    return this.taxDeterminationService
      .determineCreateInput(input);
  }

  async transition(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesInvoiceId: string;
    action: SalesInvoiceTransition;
    updatedBy?: string | null;
    cancellationReason?: string | null;
  }): Promise<
  FinanceVoucherExecutionResult<SalesInvoice>> {
    const existing = await this.invoiceRepository.findById(params);

    if (!existing) {
      throw new Error("Sales invoice not found.");
    }

    const transitionError = SalesInvoiceRules.validateTransition(
      existing.status,
      params.action
    );

    if (transitionError) {
      throw new Error(transitionError);
    }

    const nextStatus = SalesInvoiceRules.transitionStatus(params.action);

    if (nextStatus === "POSTED") {
      SalesInvoiceTaxDeterminationService
        .ensurePostableSnapshot(
          existing,
        );

      const trustedSnapshot =
        SalesInvoiceTaxDeterminationService
          .parseSnapshot(
            existing
              .taxProfileSnapshot,
          );

      if (!trustedSnapshot) {
        throw new Error(
          "A valid determined GST snapshot is required before posting.",
        );
      }

      const statutoryPreview =
        this.statutoryPreviewService
          .previewFromTrustedSnapshot(
            {
              documentType:
                "SALES_INVOICE",
              documentId:
                existing.id,
              transactionDate:
                existing.invoiceDate,
              lawVersion:
                "2017",
              lines: (
                existing.lines ?? []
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
                      existing
                        .customerId,
                    billingMode:
                      existing
                        .billingMode,
                  },
                }),
              ),
            },
            trustedSnapshot,
          );

      this.statutorySnapshotService
        .ensurePostable(
          statutoryPreview,
        );

      await this.statutorySnapshotService
        .persistFromPreview({
          tenantId:
            existing.tenantId,
          financeTenantId:
            existing.financeTenantId,
          organizationId:
            existing.organizationId,
          documentType:
            "SALES_INVOICE",
          documentId:
            existing.id,
          preview:
            statutoryPreview,
          createdBy:
            params.updatedBy ??
            null,
        });

      if (!existing.invoiceNumber) {
        const allocation =
          await this.numberSeriesService
            .allocateDefault({
              tenantId:
                existing.tenantId,
              financeTenantId:
                existing.financeTenantId,
              organizationId:
                existing.organizationId,
              documentType:
                "SALES_INVOICE",
              financialYearId:
                existing.financialYearId,
              userId:
                params.updatedBy ??
                null,
            });

        await this.invoiceRepository
          .assignInvoiceNumber({
            tenantId:
              existing.tenantId,
            financeTenantId:
              existing.financeTenantId,
            organizationId:
              existing.organizationId,
            salesInvoiceId:
              existing.id,
            invoiceNumber:
              allocation
                .generatedNumber,
            updatedBy:
              params.updatedBy ??
              null,
          });
      }
    }

    if (nextStatus === "REVERSED") {
      if (!existing.postingRequestId) {
        throw new Error("Posted sales invoice has no posting request to reverse.");
      }
      const reason = params.cancellationReason?.trim();
      if (!reason) throw new Error("Reversal reason is required.");
      const postingService = new PostingService(new PostingRepository(this.db));
      await postingService.reverseRequest(
        existing.tenantId, existing.financeTenantId, existing.organizationId,
        existing.postingRequestId, reason, params.updatedBy ?? null,
      );
    }

    const invoice = await this.invoiceRepository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      salesInvoiceId: params.salesInvoiceId,
      status: nextStatus,
      updatedBy: params.updatedBy ?? null,
      cancellationReason: params.cancellationReason ?? null,
    });

    if (nextStatus !== "POSTED") {
      return { document: invoice };
    }
    const pipelinePayloads =
  await this.pipelineBuilder.buildPipelinePayloads(
    invoice,
    params.updatedBy,
  );

  const frameworkExecution =
  await financeVoucherPipelineService.execute({
    eventCode: "SALES_INVOICE",
    voucherCode: "SALES_INVOICE",

    tenantId: invoice.tenantId,
    financeTenantId: invoice.financeTenantId,
    organizationId: invoice.organizationId,
    financialYearId: invoice.financialYearId,

    sourceModule: "sales-engine",
    sourceDocumentId: invoice.id,
    sourceDocumentNumber: invoice.invoiceNumber ?? undefined,
    sourceDocumentDate: invoice.invoiceDate,

    pipelinePayloads,

    metadata: {
      frameworkMode: "EXECUTE",
      userId: params.updatedBy ?? "system",
      db: this.db,

      onPostingCreated: async (
        postingRequestId: string,
      ) => {
        await this.invoiceRepository.updatePostingRequest({
          tenantId: invoice.tenantId,
          financeTenantId: invoice.financeTenantId,
          organizationId: invoice.organizationId,
          salesInvoiceId: invoice.id,
          postingRequestId,
        });
      },

      buildReportingInput: ({
        postingRequestId,
        taxDetermination,
      }: {
        postingRequestId: string;
        taxDetermination: unknown;
      }) =>
        this.pipelineBuilder.buildReportingPosting(
          invoice,
          postingRequestId,
          taxDetermination as { reporting: unknown },
          params.updatedBy,
        ),
    },
  });


    const decisionPipelineResult =
  frameworkExecution.pipelineResults.decision;

const decisionResult =
  decisionPipelineResult?.output?.decision as
    | {
        plan: {
          mandatoryInstructions: Array<{
            action: string;
            payload: Record<string, unknown>;
          }>;
        };
      }
    | undefined;

if (
  !frameworkExecution.success ||
  !decisionPipelineResult?.success ||
  !decisionResult
) {
  throw new Error("Sales Invoice decision execution failed.");
}

    

    const refreshedInvoice =
  await this.invoiceRepository.findById({
    tenantId: invoice.tenantId,
    financeTenantId: invoice.financeTenantId,
    organizationId: invoice.organizationId,
    salesInvoiceId: invoice.id,
  });

if (!refreshedInvoice) {
  throw new Error("Sales invoice could not be reloaded.");
}

return {
  document: refreshedInvoice,
  decision: decisionResult,
  frameworkExecution,
};
  }

  async preview(params: { tenantId:string; financeTenantId:string; organizationId:string; salesInvoiceId:string }) {
    const invoice = await this.invoiceRepository.findById(params);
    if (!invoice) throw new Error("Sales invoice not found.");
    if (invoice.status !== "DRAFT") throw new Error("Only draft sales invoices can be previewed.");
    return this.pipelineBuilder.preview(invoice);
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesInvoice[]> {
    return this.invoiceRepository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesInvoiceId: string;
  }): Promise<SalesInvoice | null> {
    return this.invoiceRepository.findById(params);
  }
}