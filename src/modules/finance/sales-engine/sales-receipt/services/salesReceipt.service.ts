import type { BusinessContext } from "../../../../../kernel";
import type { FinanceD1Database } from "../../../shared/base/BaseFinanceRepository";
import { ObligationExecutor } from "../../../obligation-engine/executors/obligation.executor";
import type { AdjustObligationInput } from "../../../obligation-engine/entities";
import { ObligationRepository } from "../../../obligation-engine/repositories";
import { PostingRepository } from "../../../posting-engine/repositories/posting.repository";
import { PostingService } from "../../../posting-engine/services/posting.service";
import { SalesReceiptRules } from "../business-rules";
import { ReferenceResolutionService } from "../../../transaction-foundation/services/referenceResolution.service";
import { TransactionImpactPreviewService } from "../../../transaction-foundation/services/transactionImpactPreview.service";
import type {
  CreateSalesReceiptInput,
  SalesReceipt,
  SalesReceiptTransition,
} from "../entities";
import { SalesReceiptRepository } from "../repositories";
import { SalesReceiptValidator } from "../validators";

export class SalesReceiptService {
  private readonly receiptRepository: SalesReceiptRepository;
  private readonly references: ReferenceResolutionService;
  private readonly previews: TransactionImpactPreviewService;

  constructor(private readonly db: FinanceD1Database) {
    this.receiptRepository = new SalesReceiptRepository(db);
    this.references = new ReferenceResolutionService(db);
    this.previews = new TransactionImpactPreviewService(db);
  }

  async create(input: CreateSalesReceiptInput): Promise<SalesReceipt> {
    const validationErrors = SalesReceiptValidator.validateCreate(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(" "));
    }

    const ruleErrors = SalesReceiptRules.evaluateCreate(input);

    if (ruleErrors.length > 0) {
      throw new Error(ruleErrors.join(" "));
    }

    return this.receiptRepository.create(input);
  }

  async transition(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
    action: SalesReceiptTransition;
    updatedBy?: string | null;
    cancellationReason?: string | null;
  }): Promise<SalesReceipt> {
    const existing = await this.receiptRepository.findById(params);

    if (!existing) {
      throw new Error("Sales receipt not found.");
    }

    const transitionError = SalesReceiptRules.validateTransition(
      existing.status,
      params.action
    );

    if (transitionError) {
      throw new Error(transitionError);
    }

    const nextStatus = SalesReceiptRules.transitionStatus(params.action);

    const receipt = await this.receiptRepository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      salesReceiptId: params.salesReceiptId,
      status: nextStatus,
      updatedBy: params.updatedBy ?? null,
      cancellationReason: params.cancellationReason ?? null,
    });

    if (nextStatus !== "POSTED") {
      return receipt;
    }

    const context: BusinessContext = {
      tenantId: receipt.tenantId,
      financeTenantId: receipt.financeTenantId,
      organizationId: receipt.organizationId,
      financialYearId: receipt.financialYearId,
      userId: params.updatedBy ?? "system",
      timestamp: new Date().toISOString(),
    };

    const obligationExecutor = new ObligationExecutor(
      new ObligationRepository(this.db)
    );

    for (const line of receipt.lines ?? []) {
      const adjustInput: AdjustObligationInput = {
        organizationId: receipt.organizationId,
        financialYearId: receipt.financialYearId,
        obligationId: line.obligationId,
        settledAmountDelta: line.receiptAmount,
        reason: "Sales receipt posted.",
        metadata: {
          salesReceiptId: receipt.id,
          sourceDocumentType: line.sourceDocumentType,
          sourceDocumentId: line.sourceDocumentId,
        },
      };

      const obligationExecution = await obligationExecutor.execute(context, {
        action: "ADJUST",
        input: adjustInput,
      });

      if (!obligationExecution.success || !obligationExecution.data) {
        const issueMessage = obligationExecution.issues
          .map((issue) => `${issue.code}: ${issue.message}`)
          .join(" ");

        throw new Error(issueMessage || "Failed to adjust receivable obligation.");
      }
    }

    const postingService = new PostingService(new PostingRepository(this.db));
    const settlement = await this.references.resolveConfiguredAccount(
      receipt.tenantId, receipt.organizationId,
      { purpose: "RECEIPT_SETTLEMENT", partyId:null, explicitAccountId:null, settlementAccountId:receipt.bankAccountId },
    );
    const receivable = await this.references.resolveConfiguredAccount(
      receipt.tenantId, receipt.organizationId,
      { purpose: "RECEIVABLE_CONTROL", partyId:receipt.customerId, explicitAccountId:null, settlementAccountId:null },
    );

    const postingRequest = await postingService.createRequest({
      tenantId: receipt.tenantId,
      financeTenantId: receipt.financeTenantId,
      organizationId: receipt.organizationId,
      sourceEngine: "FINANCE",
      sourceType: "RECEIPT",
      sourceId: receipt.id,
      postingDate: receipt.receiptDate,
      financialYearId: receipt.financialYearId,
      accountingPeriodId: null,
      referenceNumber: receipt.receiptNumber ?? receipt.referenceNumber ?? null,
      narration: receipt.narration ?? "Sales Receipt",
      userId: params.updatedBy ?? null,
      lines: [
        {
          accountId: settlement.account.value,
          partyId: null,
          debit: receipt.totalAmount,
          credit: 0,
          lineNarration: "Bank receipt",
          sourceLineId: null,
          sequenceNumber: 10,
        },
        {
          accountId: receivable.account.value,
          partyId: receipt.customerId,
          debit: 0,
          credit: receipt.totalAmount,
          lineNarration: "Customer receivable settled",
          sourceLineId: null,
          sequenceNumber: 20,
        },
      ],
    });

    await this.receiptRepository.updatePostingRequest({
      tenantId: receipt.tenantId,
      financeTenantId: receipt.financeTenantId,
      organizationId: receipt.organizationId,
      salesReceiptId: receipt.id,
      postingRequestId: postingRequest.id,
      updatedBy: params.updatedBy ?? null,
    });
await postingService.validateRequest(
  receipt.tenantId,
  receipt.financeTenantId,
  receipt.organizationId,
  postingRequest.id,
  params.updatedBy ?? null
);

await postingService.postRequest(
  receipt.tenantId,
  receipt.financeTenantId,
  receipt.organizationId,
  postingRequest.id,
  params.updatedBy ?? null
);
    await this.receiptRepository.recordEvent({
      tenantId: receipt.tenantId,
      financeTenantId: receipt.financeTenantId,
      organizationId: receipt.organizationId,
      salesReceiptId: receipt.id,
      eventType: "SALES_RECEIPT_POSTED",
      eventPayload: JSON.stringify({
        totalAmount: receipt.totalAmount,
        postingRequestId: postingRequest.id,
      }),
      createdBy: params.updatedBy ?? null,
    });

    const updated = await this.receiptRepository.findById(params);

    if (!updated) {
      throw new Error("Sales receipt not found after posting.");
    }

    return updated;
  }

  async preview(params: { tenantId:string; financeTenantId:string; organizationId:string; salesReceiptId:string }) {
    const receipt = await this.receiptRepository.findById(params);
    if (!receipt) throw new Error("Sales receipt not found.");
    const settlement = await this.references.resolveConfiguredAccount(receipt.tenantId, receipt.organizationId,
      { purpose:"RECEIPT_SETTLEMENT", partyId:null, explicitAccountId:null, settlementAccountId:receipt.bankAccountId });
    const receivable = await this.references.resolveConfiguredAccount(receipt.tenantId, receipt.organizationId,
      { purpose:"RECEIVABLE_CONTROL", partyId:receipt.customerId, explicitAccountId:null, settlementAccountId:null });
    return this.previews.preview(receipt.tenantId, receipt.organizationId, {
      documentType:"SALES_RECEIPT", currencyCode:"INR", grossAmount:receipt.totalAmount,
      netAmount:receipt.totalAmount, allocatedAmount:receipt.totalAmount, unallocatedAmount:0,
      ledgerLines:[
        {accountId:settlement.account.value,debitAmount:receipt.totalAmount,creditAmount:0,source:settlement.source,sourceLabel:settlement.sourceLabel},
        {accountId:receivable.account.value,partyId:receipt.customerId,debitAmount:0,creditAmount:receipt.totalAmount,source:receivable.source,sourceLabel:receivable.sourceLabel},
      ], partyMovements:[{partyId:receipt.customerId,movementAmount:-receipt.totalAmount}],
    });
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesReceipt[]> {
    return this.receiptRepository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    salesReceiptId: string;
  }): Promise<SalesReceipt | null> {
    return this.receiptRepository.findById(params);
  }
}