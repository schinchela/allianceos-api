import type {
  EInvoiceInput,
  EInvoiceResult,
  EInvoiceValidationError,
} from "../entities";

import type {
  EInvoiceProvider,
  EInvoiceProviderInfo,
} from "./eInvoice.provider";

function validateInput(
  input: EInvoiceInput,
): EInvoiceValidationError[] {
  const errors: EInvoiceValidationError[] = [];

  if (!input.invoiceNumber) {
    errors.push({
      field: "invoiceNumber",
      code: "INVOICE_NUMBER_REQUIRED",
      message: "Invoice number is required for e-Invoice.",
    });
  }

  if (!input.invoiceDate) {
    errors.push({
      field: "invoiceDate",
      code: "INVOICE_DATE_REQUIRED",
      message: "Invoice date is required for e-Invoice.",
    });
  }

  if (!input.supplierGstin) {
    errors.push({
      field: "supplierGstin",
      code: "SUPPLIER_GSTIN_REQUIRED",
      message: "Supplier GSTIN is required for India e-Invoice.",
    });
  }

  if (!input.taxableValue || input.taxableValue <= 0) {
    errors.push({
      field: "taxableValue",
      code: "TAXABLE_VALUE_REQUIRED",
      message: "Taxable value must be greater than zero.",
    });
  }

  return errors;
}

export class IndiaGstEInvoiceProvider implements EInvoiceProvider {
  readonly info: EInvoiceProviderInfo = {
    providerCode: "INDIA_GST_EINVOICE_2017",
    providerName: "India GST e-Invoice Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: EInvoiceInput): boolean {
    return (
      input.countryCode === "IN" &&
      input.lawCode === "INDIA_GST" &&
      input.lawVersion === "2017"
    );
  }

  async prepare(input: EInvoiceInput): Promise<EInvoiceResult> {
    const validationErrors = validateInput(input);

    if (validationErrors.length > 0) {
      return {
        status: "FAILED",
        providerCode: this.info.providerCode,
        providerName: this.info.providerName,
        countryCode: input.countryCode,
        lawCode: input.lawCode,
        lawVersion: input.lawVersion,
        schemaVersion: "GST-EINV-1.1",
        validationErrors,
        warnings: [],
        explanation:
          "India GST e-Invoice preparation failed validation.",
        metadata: {
          invoiceNumber: input.invoiceNumber,
        },
      };
    }

    if (!input.recipientGstin) {
      return {
        status:
          "NOT_APPLICABLE",
        providerCode:
          this.info.providerCode,
        providerName:
          this.info.providerName,
        countryCode:
          input.countryCode,
        lawCode:
          input.lawCode,
        lawVersion:
          input.lawVersion,
        schemaVersion:
          "GST-EINV-1.1",
        validationErrors: [],
        warnings: [],
        explanation:
          "India e-Invoice is not applicable because the recipient is not GST registered.",
        metadata: {
          supplierGstin:
            input.supplierGstin,
          recipientGstin:
            null,
          invoiceNumber:
            input.invoiceNumber,
          transactionClass:
            "B2C",
        },
      };
    }

    return {
      status: "READY",
      providerCode: this.info.providerCode,
      providerName: this.info.providerName,
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      schemaVersion: "GST-EINV-1.1",
      irn: null,
      acknowledgementNumber: null,
      acknowledgementDate: null,
      governmentReference: null,
      signedInvoice: null,
      signedQRCode: null,
      qrCodePayload: null,
      validationErrors: [],
      warnings: [],
      explanation:
        "India GST e-Invoice payload is ready for IRP submission.",
      metadata: {
        provider: "NIC_OR_IRIS",
        invoiceNumber: input.invoiceNumber,
        invoiceDate: input.invoiceDate,
        documentType: input.documentType,
        reportingCode: input.reportingCode ?? null,
      },
    };
  }
}