import type { BusinessContext } from "../../../../kernel";
import {
  DecisionExecutor,
  type BusinessDecisionInput,
  type BusinessDecisionResult,
} from "../../decision-engine";
import type { CreateSalesQuotationInput, SalesQuotation } from "../entities";
import { defaultSalesAdapter, type SalesAdapter } from "../adapters";
import {
  SalesQuotationRules,
  type SalesQuotationTransition,
} from "../business-rules";
import { SalesOrderRepository, SalesQuotationRepository } from "../repositories";
import { SalesQuotationValidator } from "../validators";

type D1Database = ConstructorParameters<typeof SalesQuotationRepository>[0];

export class SalesQuotationService {
  private readonly quotationRepository: SalesQuotationRepository;
private readonly orderRepository: SalesOrderRepository;

  constructor(
    db: D1Database,
    private readonly adapter: SalesAdapter = defaultSalesAdapter
  ) {
    this.quotationRepository = new SalesQuotationRepository(db);
    this.orderRepository = new SalesOrderRepository(db);
  }

  async create(input: CreateSalesQuotationInput): Promise<{
    quotation: SalesQuotation;
    decisionResult: BusinessDecisionResult;
    warnings: string[];
    explanation: string[];
  }> {
    const validationErrors = SalesQuotationValidator.validateCreate(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(" "));
    }

    const adapterErrors = await this.adapter.validateQuotation?.(input);

    if (adapterErrors && adapterErrors.length > 0) {
      throw new Error(adapterErrors.join(" "));
    }

    const ruleResult = SalesQuotationRules.evaluateCreate(input);

    if (!ruleResult.passed) {
      throw new Error(ruleResult.errors.join(" "));
    }

    const preparedInput =
      (await this.adapter.beforeCreateQuotation?.(input)) ?? input;

    const quotation = await this.quotationRepository.create(preparedInput);

    const decisionExecutor = new DecisionExecutor();

    const context: BusinessContext = {
      tenantId: quotation.tenantId,
      financeTenantId: quotation.financeTenantId,
      organizationId: quotation.organizationId,
      financialYearId: quotation.financialYearId,
      userId: quotation.createdBy ?? "system",
      timestamp: new Date().toISOString(),
    };

    const decisionInput: BusinessDecisionInput = {
      organizationId: quotation.organizationId,
      financialYearId: quotation.financialYearId,
      eventType: "SALES_QUOTATION_CREATED",
      sourceEngine: "sales-engine",
      sourceDocumentType: "SALES_QUOTATION",
      sourceDocumentId: quotation.id,
      partyId: quotation.customerId,
      documentDate: quotation.quotationDate,
      grossAmount: quotation.totalAmount,
      netAmount: quotation.totalAmount,
      metadata: {
        tenantId: quotation.tenantId,
        financeTenantId: quotation.financeTenantId,
        quotationNumber: quotation.quotationNumber,
        status: quotation.status,
        lineCount: quotation.lines?.length ?? 0,
      },
    };

    const decisionExecution = await decisionExecutor.execute(
      context,
      decisionInput
    );

    if (!decisionExecution.success || !decisionExecution.data) {
      const issueMessage = decisionExecution.issues
        .map((issue) => `${issue.code}: ${issue.message}`)
        .join(" ");

      throw new Error(
        issueMessage || "Decision Engine did not return a result."
      );
    }

    const decisionResult = decisionExecution.data;

    await this.adapter.afterCreateQuotation?.(quotation.id);

    return {
      quotation,
      decisionResult,
      warnings: [...ruleResult.warnings, ...decisionResult.plan.warnings],
      explanation: ruleResult.explanation,
    };
  }

  async transition(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    quotationId: string;
    action: SalesQuotationTransition;
    updatedBy?: string | null;
  }): Promise<SalesQuotation> {
    const existing = await this.quotationRepository.findById(params);

    if (!existing) {
      throw new Error("Sales quotation not found.");
    }

    const transitionError = SalesQuotationRules.validateTransition(
      existing.status,
      params.action
    );

    if (transitionError) {
      throw new Error(transitionError);
    }

    const nextStatus = SalesQuotationRules.transitionStatus(params.action);

    const updated = await this.quotationRepository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      quotationId: params.quotationId,
      status: nextStatus,
      updatedBy: params.updatedBy ?? null,
    });

    await this.quotationRepository.recordEvent({
      id: `fse_${crypto.randomUUID().replace(/-/g, "")}`,
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      organizationId: params.organizationId,
      documentType: "QUOTATION",
      documentId: params.quotationId,
      eventType: `SALES_QUOTATION_${nextStatus}`,
      eventPayload: JSON.stringify({
        previousStatus: existing.status,
        nextStatus,
        action: params.action,
      }),
      createdAt: new Date().toISOString(),
      createdBy: params.updatedBy ?? null,
    });

    return updated;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<SalesQuotation[]> {
    return this.quotationRepository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    quotationId: string;
  }): Promise<SalesQuotation | null> {
    return this.quotationRepository.findById(params);
  }

  async convertToOrder(params: {
  tenantId: string;
  financeTenantId: string;
  organizationId: string;
  quotationId: string;
  createdBy?: string | null;
}): Promise<{
  quotation: SalesQuotation;
  salesOrderId: string;
}> {
  const quotation = await this.quotationRepository.findById(params);

  if (!quotation) {
    throw new Error("Sales quotation not found.");
  }

  const transitionError = SalesQuotationRules.validateTransition(
    quotation.status,
    "CONVERT_TO_ORDER"
  );

  if (transitionError) {
    throw new Error(transitionError);
  }

  const order = await this.orderRepository.createFromQuotation({
    quotation,
    createdBy: params.createdBy ?? null,
  });

  const updatedQuotation = await this.quotationRepository.updateStatus({
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    organizationId: params.organizationId,
    quotationId: params.quotationId,
    status: "CONVERTED",
    updatedBy: params.createdBy ?? null,
  });

  await this.quotationRepository.recordEvent({
    id: `fse_${crypto.randomUUID().replace(/-/g, "")}`,
    tenantId: params.tenantId,
    financeTenantId: params.financeTenantId,
    organizationId: params.organizationId,
    documentType: "QUOTATION",
    documentId: params.quotationId,
    eventType: "SALES_QUOTATION_CONVERTED",
    eventPayload: JSON.stringify({
      previousStatus: quotation.status,
      nextStatus: "CONVERTED",
      salesOrderId: order.salesOrderId,
    }),
    createdAt: new Date().toISOString(),
    createdBy: params.createdBy ?? null,
  });

  return {
    quotation: updatedQuotation,
    salesOrderId: order.salesOrderId,
  };
}
}