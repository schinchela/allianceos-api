import { BaseFinanceRepository } from "../../shared/base/BaseFinanceRepository";
import { FinanceId } from "../../shared/ids/FinanceId";
import type {
  FinanceSeeder,
  FinanceSeederContext,
  FinanceSeederResult,
} from "./financeSeeder.types";
import { emptySeederResult } from "./financeSeeder.types";

interface DefaultVoucherTypeDefinition {
  voucherCode: string;
  voucherName: string;
  voucherCategory:
    | "JOURNAL"
    | "PAYMENT"
    | "RECEIPT"
    | "CONTRA"
    | "SALES"
    | "PURCHASE"
    | "DEBIT_NOTE"
    | "CREDIT_NOTE"
    | "OPENING"
    | "CLOSING";
  defaultPrefix: string;
  affectsCashBank: boolean;
  affectsParty: boolean;
  affectsInventory: boolean;
  affectsTax: boolean;
  postingAllowed: boolean;
  approvalRequired: boolean;
  autoNumbering: boolean;
  allowManualNumber: boolean;
  displayOrder: number;
}

const DEFAULT_VOUCHER_TYPES: DefaultVoucherTypeDefinition[] = [
  {
    voucherCode: "JV",
    voucherName: "Journal Voucher",
    voucherCategory: "JOURNAL",
    defaultPrefix: "JV",
    affectsCashBank: false,
    affectsParty: false,
    affectsInventory: false,
    affectsTax: false,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 10,
  },
  {
    voucherCode: "PV",
    voucherName: "Payment Voucher",
    voucherCategory: "PAYMENT",
    defaultPrefix: "PV",
    affectsCashBank: true,
    affectsParty: true,
    affectsInventory: false,
    affectsTax: true,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 20,
  },
  {
    voucherCode: "RV",
    voucherName: "Receipt Voucher",
    voucherCategory: "RECEIPT",
    defaultPrefix: "RV",
    affectsCashBank: true,
    affectsParty: true,
    affectsInventory: false,
    affectsTax: true,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 30,
  },
  {
    voucherCode: "CV",
    voucherName: "Contra Voucher",
    voucherCategory: "CONTRA",
    defaultPrefix: "CV",
    affectsCashBank: true,
    affectsParty: false,
    affectsInventory: false,
    affectsTax: false,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 40,
  },
  {
    voucherCode: "SV",
    voucherName: "Sales Voucher",
    voucherCategory: "SALES",
    defaultPrefix: "SV",
    affectsCashBank: false,
    affectsParty: true,
    affectsInventory: true,
    affectsTax: true,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 50,
  },
  {
    voucherCode: "PUR",
    voucherName: "Purchase Voucher",
    voucherCategory: "PURCHASE",
    defaultPrefix: "PUR",
    affectsCashBank: false,
    affectsParty: true,
    affectsInventory: true,
    affectsTax: true,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 60,
  },
  {
    voucherCode: "DN",
    voucherName: "Debit Note",
    voucherCategory: "DEBIT_NOTE",
    defaultPrefix: "DN",
    affectsCashBank: false,
    affectsParty: true,
    affectsInventory: true,
    affectsTax: true,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 70,
  },
  {
    voucherCode: "CN",
    voucherName: "Credit Note",
    voucherCategory: "CREDIT_NOTE",
    defaultPrefix: "CN",
    affectsCashBank: false,
    affectsParty: true,
    affectsInventory: true,
    affectsTax: true,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 80,
  },
  {
    voucherCode: "OB",
    voucherName: "Opening Balance Voucher",
    voucherCategory: "OPENING",
    defaultPrefix: "OB",
    affectsCashBank: false,
    affectsParty: false,
    affectsInventory: false,
    affectsTax: false,
    postingAllowed: true,
    approvalRequired: false,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 90,
  },
  {
    voucherCode: "CL",
    voucherName: "Closing Voucher",
    voucherCategory: "CLOSING",
    defaultPrefix: "CL",
    affectsCashBank: false,
    affectsParty: false,
    affectsInventory: false,
    affectsTax: false,
    postingAllowed: true,
    approvalRequired: true,
    autoNumbering: true,
    allowManualNumber: false,
    displayOrder: 100,
  },
];

class DefaultVoucherTypesSeederRepository extends BaseFinanceRepository {
  constructor(db: D1Database) {
    super(db);
  }
  async findVoucherType(
    financeTenantId: string,
    organizationId: string,
    voucherCode: string,
  ): Promise<{ id: string } | null> {
    return this.first<{ id: string }>(
      `SELECT id
       FROM finance_voucher_types
       WHERE finance_tenant_id = ?
         AND organization_id = ?
         AND voucher_code = ?
         AND deleted_at IS NULL`,
      [financeTenantId, organizationId, this.normalizeCode(voucherCode)],
    );
  }

  async createVoucherType(
    context: FinanceSeederContext,
    definition: DefaultVoucherTypeDefinition,
  ): Promise<void> {
    await this.run(
      `INSERT INTO finance_voucher_types (
        id,
        finance_tenant_id,
        organization_id,
        voucher_code,
        voucher_name,
        voucher_category,
        default_prefix,
        affects_cash_bank,
        affects_party,
        affects_inventory,
        affects_tax,
        posting_allowed,
        approval_required,
        auto_numbering,
        allow_manual_number,
        is_system,
        display_order,
        status,
        created_at,
        created_by,
        updated_at,
        updated_by,
        version
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 'ACTIVE', ?, ?, ?, ?, 1)`,
      [
        FinanceId.create("fvt"),
        context.financeTenantId,
        context.organizationId,
        this.normalizeCode(definition.voucherCode),
        definition.voucherName,
        definition.voucherCategory,
        definition.defaultPrefix,
        this.boolToInt(definition.affectsCashBank),
        this.boolToInt(definition.affectsParty),
        this.boolToInt(definition.affectsInventory),
        this.boolToInt(definition.affectsTax),
        this.boolToInt(definition.postingAllowed),
        this.boolToInt(definition.approvalRequired),
        this.boolToInt(definition.autoNumbering),
        this.boolToInt(definition.allowManualNumber),
        definition.displayOrder,
        context.now,
        context.userId,
        context.now,
        context.userId,
      ],
    );
  }
}

export class DefaultVoucherTypesSeeder implements FinanceSeeder {
  readonly seederCode = "DEFAULT_VOUCHER_TYPES";

  constructor(private readonly repository: DefaultVoucherTypesSeederRepository) {}

  static create(db: D1Database): DefaultVoucherTypesSeeder {
    return new DefaultVoucherTypesSeeder(new DefaultVoucherTypesSeederRepository(db));
  }

  async seed(context: FinanceSeederContext): Promise<FinanceSeederResult> {
    const result = emptySeederResult(this.seederCode);

    for (const definition of DEFAULT_VOUCHER_TYPES) {
      const existing = await this.repository.findVoucherType(
        context.financeTenantId,
        context.organizationId,
        definition.voucherCode,
      );

      if (existing && !context.force) {
        result.skipped += 1;
        continue;
      }

      if (existing && context.force) {
        result.skipped += 1;
        result.warnings.push(
          `Voucher type ${definition.voucherCode} already exists and was not overwritten.`,
        );
        continue;
      }

      await this.repository.createVoucherType(context, definition);
      result.created += 1;
    }

    return result;
  }
}