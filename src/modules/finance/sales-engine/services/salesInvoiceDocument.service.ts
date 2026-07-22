import type {
  SalesInvoice,
} from "../entities";
import {
  SalesInvoiceService,
} from "./salesInvoice.service";
import type {
  SalesInvoiceDocument,
  SalesInvoiceDocumentSeller,
} from "./salesInvoiceDocument.types";

type Query = {
  bind(...values: unknown[]): {
    first<T = unknown>(): Promise<T | null>;
  };
};

type Database = {
  prepare(sql: string): Query;
};

function parseJson(
  value: unknown,
): Record<string, unknown> | null {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    return null;
  }

  try {
    const parsed =
      JSON.parse(value) as unknown;

    return parsed &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
  } catch {
    return null;
  }
}

function titleCaseNumber(
  value: number,
): string {
  const units = [
    "",
    "One",
    "Two",
    "Three",
    "Four",
    "Five",
    "Six",
    "Seven",
    "Eight",
    "Nine",
    "Ten",
    "Eleven",
    "Twelve",
    "Thirteen",
    "Fourteen",
    "Fifteen",
    "Sixteen",
    "Seventeen",
    "Eighteen",
    "Nineteen",
  ];

  const tens = [
    "",
    "",
    "Twenty",
    "Thirty",
    "Forty",
    "Fifty",
    "Sixty",
    "Seventy",
    "Eighty",
    "Ninety",
  ];

  const underHundred = (
    amount: number,
  ): string => {
    if (amount < 20) {
      return units[amount];
    }

    return [
      tens[Math.floor(amount / 10)],
      units[amount % 10],
    ].filter(Boolean).join(" ");
  };

  const underThousand = (
    amount: number,
  ): string => {
    if (amount < 100) {
      return underHundred(amount);
    }

    return [
      `${units[Math.floor(amount / 100)]} Hundred`,
      underHundred(amount % 100),
    ].filter(Boolean).join(" ");
  };

  if (value === 0) {
    return "Zero";
  }

  const parts: string[] = [];
  let remaining = value;

  const crore = Math.floor(
    remaining / 10000000,
  );

  if (crore) {
    parts.push(
      `${titleCaseNumber(crore)} Crore`,
    );
    remaining %= 10000000;
  }

  const lakh = Math.floor(
    remaining / 100000,
  );

  if (lakh) {
    parts.push(
      `${underThousand(lakh)} Lakh`,
    );
    remaining %= 100000;
  }

  const thousand = Math.floor(
    remaining / 1000,
  );

  if (thousand) {
    parts.push(
      `${underThousand(thousand)} Thousand`,
    );
    remaining %= 1000;
  }

  if (remaining) {
    parts.push(
      underThousand(remaining),
    );
  }

  return parts.join(" ");
}

function amountInWords(
  amount: number,
  currencyCode: string,
): string {
  const normalized =
    Math.round(
      Number(amount || 0) * 100,
    );

  const whole =
    Math.floor(normalized / 100);

  const fraction =
    normalized % 100;

  const currency =
    currencyCode === "INR"
      ? "Rupees"
      : currencyCode;

  const fractionLabel =
    currencyCode === "INR"
      ? "Paise"
      : "Cents";

  return [
    currency,
    titleCaseNumber(whole),
    fraction
      ? `${fractionLabel} ${titleCaseNumber(fraction)}`
      : null,
    "Only",
  ].filter(Boolean).join(" ");
}

export class SalesInvoiceDocumentService {
  public constructor(
    private readonly db: Database,
  ) {}

  private async seller(
    financeTenantId: string,
    organizationId: string,
    salesInvoiceId: string,
  ): Promise<SalesInvoiceDocumentSeller> {
    const organization =
      await this.db.prepare(`
        SELECT
          id,
          organization_code AS organizationCode,
          organization_name AS organizationName,
          legal_name AS legalName,
          base_currency AS baseCurrency,
          currency_symbol AS currencySymbol
        FROM finance_organizations
        WHERE finance_tenant_id = ?
          AND id = ?
          AND deleted_at IS NULL
        LIMIT 1
      `).bind(
        financeTenantId,
        organizationId,
      ).first<{
        id: string;
        organizationCode: string | null;
        organizationName: string;
        legalName: string | null;
        baseCurrency: string | null;
        currencySymbol: string | null;
      }>();

    if (!organization) {
      throw new Error(
        "Finance organization was not found.",
      );
    }

    const profile =
      await this.db.prepare(`
        SELECT
          trade_name AS tradeName,
          invoice_footer AS invoiceFooter
        FROM finance_organization_legal_profiles
        WHERE finance_tenant_id = ?
          AND organization_id = ?
        LIMIT 1
      `).bind(
        financeTenantId,
        organizationId,
      ).first<{
        tradeName: string | null;
        invoiceFooter: string | null;
      }>();

    const snapshot =
      await this.db.prepare(`
        SELECT
          seller_address_json AS sellerAddressJson,
          seller_tax_registration_json AS sellerTaxRegistrationJson,
          seller_pan AS sellerPan,
          seller_contact_json AS sellerContactJson,
          remittance_bank_json AS remittanceBankJson,
          authorized_signatory_json AS authorizedSignatoryJson,
          invoice_footer AS invoiceFooter
        FROM finance_invoice_identity_snapshots
        WHERE finance_tenant_id = ?
          AND organization_id = ?
          AND source_document_type = 'SALES_INVOICE'
          AND source_document_id = ?
        ORDER BY created_at DESC
        LIMIT 1
      `).bind(
        financeTenantId,
        organizationId,
        salesInvoiceId,
      ).first<Record<string, unknown>>();

    return {
      organizationId:
        organization.id,

      organizationCode:
        organization.organizationCode,

      organizationName:
        organization.organizationName,

      legalName:
        organization.legalName,

      tradeName:
        profile?.tradeName ?? null,

      baseCurrency:
        organization.baseCurrency ??
        "INR",

      currencySymbol:
        organization.currencySymbol ??
        "₹",

      address:
        parseJson(
          snapshot?.sellerAddressJson,
        ),

      taxRegistration:
        parseJson(
          snapshot?.sellerTaxRegistrationJson,
        ),

      pan:
        typeof snapshot?.sellerPan ===
          "string"
          ? snapshot.sellerPan
          : null,

      contact:
        parseJson(
          snapshot?.sellerContactJson,
        ),

      remittanceBank:
        parseJson(
          snapshot?.remittanceBankJson,
        ),

      authorizedSignatory:
        parseJson(
          snapshot?.authorizedSignatoryJson,
        ),

      invoiceFooter:
        typeof snapshot?.invoiceFooter ===
          "string"
          ? snapshot.invoiceFooter
          : profile?.invoiceFooter ?? null,
    };
  }

  private async customer(
    tenantId: string,
    customerId: string,
  ): Promise<{
    id: string;
    code: string | null;
    displayName: string;
    legalName: string | null;
  }> {
    const customer =
      await this.db.prepare(`
        SELECT
          id,
          party_code AS code,
          display_name AS displayName,
          legal_name AS legalName
        FROM parties
        WHERE tenant_id = ?
          AND id = ?
        LIMIT 1
      `).bind(
        tenantId,
        customerId,
      ).first<{
        id: string;
        code: string | null;
        displayName: string;
        legalName: string | null;
      }>();

    if (!customer) {
      throw new Error(
        "Invoice customer was not found in Party Master.",
      );
    }

    return customer;
  }

  public async build(
    params: {
      tenantId: string;
      financeTenantId: string;
      organizationId: string;
      salesInvoiceId: string;
    },
  ): Promise<SalesInvoiceDocument> {
    const invoice =
      await new SalesInvoiceService(
        this.db as never,
      ).findById(params);

    if (!invoice) {
      throw new Error(
        "Sales invoice was not found.",
      );
    }

    if (!invoice.lines?.length) {
      throw new Error(
        "Sales invoice has no lines.",
      );
    }

    const [
      seller,
      customer,
    ] = await Promise.all([
      this.seller(
        params.financeTenantId,
        params.organizationId,
        invoice.id,
      ),
      this.customer(
        params.tenantId,
        invoice.customerId,
      ),
    ]);

    const currencyCode =
      seller.baseCurrency || "INR";

    return {
      id:
        invoice.id,

      invoiceNumber:
        invoice.invoiceNumber ??
        `DRAFT-${invoice.id.slice(-8)}`,

      invoiceDate:
        invoice.invoiceDate,

      status:
        invoice.status,

      billingMode:
        invoice.billingMode,

      referenceNumber:
        invoice.referenceNumber ?? null,

      narration:
        invoice.narration ?? null,

      seller,

      customer,

      lines:
        invoice.lines.map(
          (line) => ({
            lineNumber:
              line.lineNumber,

            itemType:
              line.itemType,

            description:
              line.description,

            hsnSacCode:
              line.hsnSacCode ?? null,

            quantity:
              Number(line.quantity),

            rate:
              Number(line.rate),

            taxableAmount:
              Number(line.amount),

            taxRate:
              Number(line.taxRate ?? 0),

            taxAmount:
              Number(line.taxAmount ?? 0),

            grossAmount:
              Number(line.grossAmount),
          }),
        ),

      totals: {
        taxableAmount:
          Number(invoice.totalAmount),

        taxAmount:
          Number(invoice.totalTaxAmount),

        invoiceAmount:
          Number(invoice.netAmount),

        amountInWords:
          amountInWords(
            Number(invoice.netAmount),
            currencyCode,
          ),

        currencyCode,

        currencySymbol:
          seller.currencySymbol,
      },

      generatedAt:
        new Date().toISOString(),
    };
  }
}
