import type {
  SalesInvoiceBillingMode,
  SalesInvoiceStatus,
} from "../entities";

export interface SalesInvoiceDocumentParty {
  id: string;
  code: string | null;
  displayName: string;
  legalName: string | null;
}

export interface SalesInvoiceDocumentSeller {
  organizationId: string;
  organizationCode: string | null;
  organizationName: string;
  legalName: string | null;
  tradeName: string | null;
  baseCurrency: string;
  currencySymbol: string;
  address: Record<string, unknown> | null;
  taxRegistration: Record<string, unknown> | null;
  pan: string | null;
  contact: Record<string, unknown> | null;
  remittanceBank: Record<string, unknown> | null;
  authorizedSignatory: Record<string, unknown> | null;
  invoiceFooter: string | null;
}

export interface SalesInvoiceDocumentLine {
  lineNumber: number;
  itemType: string;
  description: string;
  hsnSacCode: string | null;
  quantity: number;
  rate: number;
  taxableAmount: number;
  taxRate: number;
  taxAmount: number;
  grossAmount: number;
}

export interface SalesInvoiceDocument {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  status: SalesInvoiceStatus;
  billingMode: SalesInvoiceBillingMode;
  referenceNumber: string | null;
  narration: string | null;
  seller: SalesInvoiceDocumentSeller;
  customer: SalesInvoiceDocumentParty;
  lines: SalesInvoiceDocumentLine[];
  totals: {
    taxableAmount: number;
    taxAmount: number;
    invoiceAmount: number;
    amountInWords: string;
    currencyCode: string;
    currencySymbol: string;
  };
  generatedAt: string;
}
