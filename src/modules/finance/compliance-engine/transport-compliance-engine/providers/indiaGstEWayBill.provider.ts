import type {
  TransportComplianceInput,
  TransportComplianceResult,
  TransportComplianceValidationError,
} from "../entities";

import type {
  TransportComplianceProvider,
  TransportComplianceProviderInfo,
} from "./transportCompliance.provider";

function validateInput(
  input: TransportComplianceInput,
): TransportComplianceValidationError[] {
  const errors: TransportComplianceValidationError[] = [];

  if (!input.documentNumber) {
    errors.push({
      field: "documentNumber",
      code: "DOCUMENT_NUMBER_REQUIRED",
      message: "Document number is required for transport compliance.",
    });
  }

  if (!input.documentDate) {
    errors.push({
      field: "documentDate",
      code: "DOCUMENT_DATE_REQUIRED",
      message: "Document date is required for transport compliance.",
    });
  }

  if (!input.sourceStateCode) {
    errors.push({
      field: "sourceStateCode",
      code: "SOURCE_STATE_REQUIRED",
      message: "Source state is required for e-Way Bill.",
    });
  }

  if (!input.destinationStateCode) {
    errors.push({
      field: "destinationStateCode",
      code: "DESTINATION_STATE_REQUIRED",
      message: "Destination state is required for e-Way Bill.",
    });
  }

  return errors;
}

export class IndiaGstEWayBillProvider implements TransportComplianceProvider {
  readonly info: TransportComplianceProviderInfo = {
    providerCode: "INDIA_GST_EWAY_BILL_2018",
    providerName: "India GST e-Way Bill Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2018-04-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: TransportComplianceInput): boolean {
    return (
      input.countryCode === "IN" &&
      input.lawCode === "INDIA_GST" &&
      input.lawVersion === "2017"
    );
  }

  async prepare(
    input: TransportComplianceInput,
  ): Promise<TransportComplianceResult> {
    const validationErrors = validateInput(input);

    if (input.totalDocumentValue <= 50000) {
      return {
        status: "NOT_REQUIRED",
        providerCode: this.info.providerCode,
        providerName: this.info.providerName,
        countryCode: input.countryCode,
        lawCode: input.lawCode,
        lawVersion: input.lawVersion,
        documentType: "EWAY_BILL",
        documentNumber: null,
        validityFrom: null,
        validityTo: null,
        transporterId: input.transporterId ?? null,
        vehicleNumber: input.vehicleNumber ?? null,
        distanceKm: input.distanceKm ?? null,
        governmentReference: null,
        validationErrors: [],
        warnings: [],
        explanation:
          "e-Way Bill is not required because document value does not exceed the configured threshold.",
        metadata: {
          threshold: 50000,
          documentValue: input.totalDocumentValue,
        },
      };
    }

    if (validationErrors.length > 0) {
      return {
        status: "FAILED",
        providerCode: this.info.providerCode,
        providerName: this.info.providerName,
        countryCode: input.countryCode,
        lawCode: input.lawCode,
        lawVersion: input.lawVersion,
        documentType: "EWAY_BILL",
        documentNumber: null,
        validityFrom: null,
        validityTo: null,
        transporterId: input.transporterId ?? null,
        vehicleNumber: input.vehicleNumber ?? null,
        distanceKm: input.distanceKm ?? null,
        governmentReference: null,
        validationErrors,
        warnings: [],
        explanation:
          "India GST e-Way Bill preparation failed validation.",
        metadata: {
          sourceDocumentNumber: input.documentNumber,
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
      documentType: "EWAY_BILL",
      documentNumber: null,
      validityFrom: null,
      validityTo: null,
      transporterId: input.transporterId ?? null,
      vehicleNumber: input.vehicleNumber ?? null,
      distanceKm: input.distanceKm ?? null,
      governmentReference: null,
      validationErrors: [],
      warnings: [],
      explanation:
        "India GST e-Way Bill payload is ready for government portal submission.",
      metadata: {
        sourceDocumentNumber: input.documentNumber,
        sourceDocumentDate: input.documentDate,
        transportMode: input.transportMode ?? null,
      },
    };
  }
}