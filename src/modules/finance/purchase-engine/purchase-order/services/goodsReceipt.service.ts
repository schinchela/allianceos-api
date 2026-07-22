import type { FinanceD1Database } from "../../../shared/base/BaseFinanceRepository";
import type {
  CreateGoodsReceiptInput,
  GoodsReceipt,
} from "../entities";
import { GoodsReceiptValidator } from "../validators";
import { GoodsReceiptRules } from "../business-rules";
import { GoodsReceiptRepository } from "../repositories";
import { PurchaseOrderRepository } from "../repositories";

type D1Database = FinanceD1Database;

export class GoodsReceiptService {
  private readonly grnRepository: GoodsReceiptRepository;
  private readonly poRepository: PurchaseOrderRepository;

  constructor(db: D1Database) {
    this.grnRepository = new GoodsReceiptRepository(db);
    this.poRepository = new PurchaseOrderRepository(db);
  }

  async create(input: CreateGoodsReceiptInput): Promise<GoodsReceipt> {
    const validationErrors = GoodsReceiptValidator.validateCreate(input);

    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join(" "));
    }

    const purchaseOrder = await this.poRepository.findById({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseOrderId: input.purchaseOrderId,
    });

    if (!purchaseOrder) {
      throw new Error("Purchase order not found.");
    }

    const ruleErrors = GoodsReceiptRules.validateCreate(input, purchaseOrder);

    if (ruleErrors.length > 0) {
      throw new Error(ruleErrors.join(" "));
    }

    const grn = await this.grnRepository.create(input, purchaseOrder);

    await this.poRepository.applyReceipt({
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      purchaseOrderId: input.purchaseOrderId,
      receipts: input.lines,
    });

    return grn;
  }

  async list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    limit?: number;
  }): Promise<GoodsReceipt[]> {
    return this.grnRepository.list(params);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    grnId: string;
  }): Promise<GoodsReceipt | null> {
    return this.grnRepository.findById(params);
  }

  async post(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    grnId: string;
  }): Promise<GoodsReceipt> {
    return this.grnRepository.updateStatus({
      ...params,
      status: "POSTED",
    });
  }

  async cancel(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    grnId: string;
  }): Promise<GoodsReceipt> {
    return this.grnRepository.updateStatus({
      ...params,
      status: "CANCELLED",
    });
  }
}