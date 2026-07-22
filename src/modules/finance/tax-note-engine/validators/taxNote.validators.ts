import type {
  CreateTaxNoteInput,
  CreateTaxNoteLineInput,
  CreateTaxNoteTaxComponentInput,
  TaxClassificationSystem,
  TaxComponentCode,
  TaxNoteItemType,
  TaxNoteOriginalDocumentType,
  TaxNoteSupplyType,
  TaxNoteType,
  UpdateTaxNoteInput,
} from "../entities";

const MONEY_TOLERANCE = 0.01;

function requiredString(
  value: unknown,
  message: string,
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(message);
  }

  return value.trim();
}

function optionalString(
  value: unknown,
): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new Error("Expected a text value.");
  }

  const trimmed = value.trim();
  return trimmed || undefined;
}

function requiredDate(
  value: unknown,
  message: string,
): string {
  const text = requiredString(value, message);

  if (Number.isNaN(Date.parse(text))) {
    throw new Error(message);
  }

  return text;
}

function optionalDate(
  value: unknown,
  message: string,
): string | undefined {
  const text = optionalString(value);

  if (text === undefined) {
    return undefined;
  }

  if (Number.isNaN(Date.parse(text))) {
    throw new Error(message);
  }

  return text;
}

function finiteNumber(
  value: unknown,
  message: string,
): number {
  const number = Number(value);

  if (!Number.isFinite(number)) {
    throw new Error(message);
  }

  return number;
}

function nonNegativeNumber(
  value: unknown,
  message: string,
): number {
  const number = finiteNumber(value, message);

  if (number < 0) {
    throw new Error(message);
  }

  return number;
}

function positiveNumber(
  value: unknown,
  message: string,
): number {
  const number = finiteNumber(value, message);

  if (number <= 0) {
    throw new Error(message);
  }

  return number;
}

function optionalNonNegativeNumber(
  value: unknown,
  message: string,
): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return nonNegativeNumber(value, message);
}

function optionalBoolean(
  value: unknown,
): boolean | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return Boolean(value);
}

function requiredTaxNoteType(
  value: unknown,
): TaxNoteType {
  const type = requiredString(
    value,
    "Tax Note type is required.",
  );

  if (
    type !== "TAX_DEBIT_NOTE" &&
    type !== "TAX_CREDIT_NOTE"
  ) {
    throw new Error(
      "Tax Note type must be TAX_DEBIT_NOTE or TAX_CREDIT_NOTE.",
    );
  }

  return type;
}

function requiredOriginalDocumentType(
  value: unknown,
): TaxNoteOriginalDocumentType {
  const type = requiredString(
    value,
    "Original document type is required.",
  );

  const allowed: TaxNoteOriginalDocumentType[] = [
    "SALES_INVOICE",
    "PURCHASE_INVOICE",
    "TAX_DEBIT_NOTE",
    "TAX_CREDIT_NOTE",
  ];

  if (
    !allowed.includes(
      type as TaxNoteOriginalDocumentType,
    )
  ) {
    throw new Error(
      "Original document type is invalid.",
    );
  }

  return type as TaxNoteOriginalDocumentType;
}

function optionalSupplyType(
  value: unknown,
): TaxNoteSupplyType | undefined {
  const type = optionalString(value);

  if (!type) {
    return undefined;
  }

  const allowed: TaxNoteSupplyType[] = [
    "INTRA_STATE",
    "INTER_STATE",
    "EXPORT",
    "SEZ",
    "DEEMED_EXPORT",
    "OUTSIDE_SCOPE",
  ];

  if (
    !allowed.includes(
      type as TaxNoteSupplyType,
    )
  ) {
    throw new Error("Supply type is invalid.");
  }

  return type as TaxNoteSupplyType;
}

function requiredItemType(
  value: unknown,
): TaxNoteItemType {
  const type = requiredString(
    value,
    "Tax Note line item type is required.",
  );

  const allowed: TaxNoteItemType[] = [
    "GOODS",
    "SERVICE",
    "CHARGE",
    "DISCOUNT",
    "OTHER",
  ];

  if (
    !allowed.includes(type as TaxNoteItemType)
  ) {
    throw new Error(
      "Tax Note line item type is invalid.",
    );
  }

  return type as TaxNoteItemType;
}

function optionalClassificationSystem(
  value: unknown,
): TaxClassificationSystem | undefined {
  const system = optionalString(value);

  if (!system) {
    return undefined;
  }

  const allowed: TaxClassificationSystem[] = [
    "HSN",
    "SAC",
    "CUSTOMS_TARIFF",
    "VAT_CATEGORY",
  ];

  if (
    !allowed.includes(
      system as TaxClassificationSystem,
    )
  ) {
    throw new Error(
      "Tax classification system is invalid.",
    );
  }

  return system as TaxClassificationSystem;
}

function requiredComponentCode(
  value: unknown,
): TaxComponentCode {
  const code = requiredString(
    value,
    "Tax component code is required.",
  );

  const allowed: TaxComponentCode[] = [
    "CGST",
    "SGST",
    "IGST",
    "UTGST",
    "CESS",
    "OTHER",
  ];

  if (
    !allowed.includes(code as TaxComponentCode)
  ) {
    throw new Error(
      "Tax component code is invalid.",
    );
  }

  return code as TaxComponentCode;
}

function assertMoneyEquation(
  left: number,
  right: number,
  message: string,
): void {
  if (Math.abs(left - right) > MONEY_TOLERANCE) {
    throw new Error(message);
  }
}

function validateComponent(
  component: CreateTaxNoteTaxComponentInput,
): CreateTaxNoteTaxComponentInput {
  const originalRate = optionalNonNegativeNumber(
    component.originalRate,
    "Original tax component rate cannot be negative.",
  );

  const revisedRate = optionalNonNegativeNumber(
    component.revisedRate,
    "Revised tax component rate cannot be negative.",
  );

  const originalAmount = optionalNonNegativeNumber(
    component.originalAmount,
    "Original tax component amount cannot be negative.",
  );

  const revisedAmount = optionalNonNegativeNumber(
    component.revisedAmount,
    "Revised tax component amount cannot be negative.",
  );

  return {
    componentCode: requiredComponentCode(
      component.componentCode,
    ),
    originalRate,
    revisedRate,
    originalAmount,
    revisedAmount,
    taxAccountId: optionalString(
      component.taxAccountId,
    ),
  };
}

function validateLine(
  line: CreateTaxNoteLineInput,
): CreateTaxNoteLineInput {
  const classificationSystem =
    optionalClassificationSystem(
      line.classificationSystem,
    );

  const classificationCode = optionalString(
    line.classificationCode,
  );

  if (
    classificationSystem !== undefined &&
    classificationCode === undefined
  ) {
    throw new Error(
      "Classification code is required when a classification system is selected.",
    );
  }

  if (
    classificationCode !== undefined &&
    classificationSystem === undefined
  ) {
    throw new Error(
      "Classification system is required when a classification code is provided.",
    );
  }

  const quantity =
    line.quantity === undefined
      ? 1
      : positiveNumber(
          line.quantity,
          "Tax Note line quantity must be greater than zero.",
        );

  const originalUnitRate =
    line.originalUnitRate === undefined
      ? 0
      : nonNegativeNumber(
          line.originalUnitRate,
          "Original unit rate cannot be negative.",
        );

  const revisedUnitRate =
    line.revisedUnitRate === undefined
      ? 0
      : nonNegativeNumber(
          line.revisedUnitRate,
          "Revised unit rate cannot be negative.",
        );

  const originalTaxableAmount =
    nonNegativeNumber(
      line.originalTaxableAmount,
      "Original taxable amount cannot be negative.",
    );

  const revisedTaxableAmount =
    nonNegativeNumber(
      line.revisedTaxableAmount,
      "Revised taxable amount cannot be negative.",
    );

  const originalTaxRate =
    line.originalTaxRate === undefined
      ? 0
      : nonNegativeNumber(
          line.originalTaxRate,
          "Original tax rate cannot be negative.",
        );

  const revisedTaxRate =
    line.revisedTaxRate === undefined
      ? 0
      : nonNegativeNumber(
          line.revisedTaxRate,
          "Revised tax rate cannot be negative.",
        );

  const originalTaxAmount =
    nonNegativeNumber(
      line.originalTaxAmount,
      "Original tax amount cannot be negative.",
    );

  const revisedTaxAmount =
    nonNegativeNumber(
      line.revisedTaxAmount,
      "Revised tax amount cannot be negative.",
    );

  const originalGrossAmount =
    nonNegativeNumber(
      line.originalGrossAmount,
      "Original gross amount cannot be negative.",
    );

  const revisedGrossAmount =
    nonNegativeNumber(
      line.revisedGrossAmount,
      "Revised gross amount cannot be negative.",
    );

  assertMoneyEquation(
    originalGrossAmount,
    originalTaxableAmount + originalTaxAmount,
    "Original gross amount must equal original taxable amount plus original tax amount.",
  );

  assertMoneyEquation(
    revisedGrossAmount,
    revisedTaxableAmount + revisedTaxAmount,
    "Revised gross amount must equal revised taxable amount plus revised tax amount.",
  );

  const taxComponents = line.taxComponents
    ? line.taxComponents.map(validateComponent)
    : undefined;

  if (taxComponents) {
    const codes = taxComponents.map(
      (component) => component.componentCode,
    );

    if (new Set(codes).size !== codes.length) {
      throw new Error(
        "A Tax Note line cannot contain duplicate tax component codes.",
      );
    }

    const originalComponentTotal =
      taxComponents.reduce(
        (sum, component) =>
          sum + Number(component.originalAmount ?? 0),
        0,
      );

    const revisedComponentTotal =
      taxComponents.reduce(
        (sum, component) =>
          sum + Number(component.revisedAmount ?? 0),
        0,
      );

    assertMoneyEquation(
      originalComponentTotal,
      originalTaxAmount,
      "Original tax component amounts must equal the original line tax amount.",
    );

    assertMoneyEquation(
      revisedComponentTotal,
      revisedTaxAmount,
      "Revised tax component amounts must equal the revised line tax amount.",
    );
  }

  return {
    originalDocumentLineId: optionalString(
      line.originalDocumentLineId,
    ),
    itemType: requiredItemType(
      line.itemType,
    ),
    itemSourceId: optionalString(
      line.itemSourceId,
    ),
    description: requiredString(
      line.description,
      "Tax Note line description is required.",
    ),
    classificationSystem,
    classificationId: optionalString(
      line.classificationId,
    ),
    classificationCode,
    classificationDescription: optionalString(
      line.classificationDescription,
    ),
    quantity,
    unitCode: optionalString(line.unitCode),
    originalUnitRate,
    revisedUnitRate,
    originalTaxableAmount,
    revisedTaxableAmount,
    originalTaxRate,
    revisedTaxRate,
    originalTaxAmount,
    revisedTaxAmount,
    originalGrossAmount,
    revisedGrossAmount,
    taxTreatmentCode: optionalString(
      line.taxTreatmentCode,
    ),
    taxProfileId: optionalString(
      line.taxProfileId,
    ),
    reverseChargeApplicable:
      optionalBoolean(
        line.reverseChargeApplicable,
      ),
    cessApplicable:
      optionalBoolean(line.cessApplicable),
    revenueOrExpenseAccountId: optionalString(
      line.revenueOrExpenseAccountId,
    ),
    partyControlAccountId: optionalString(
      line.partyControlAccountId,
    ),
    cgstAccountId: optionalString(
      line.cgstAccountId,
    ),
    sgstAccountId: optionalString(
      line.sgstAccountId,
    ),
    igstAccountId: optionalString(
      line.igstAccountId,
    ),
    cessAccountId: optionalString(
      line.cessAccountId,
    ),
    legislativeVersionId: optionalString(
      line.legislativeVersionId,
    ),
    determinationSnapshotId: optionalString(
      line.determinationSnapshotId,
    ),
    reportingMappingId: optionalString(
      line.reportingMappingId,
    ),
    taxComponents,
  };
}

export function validateCreateTaxNote(
  input: CreateTaxNoteInput,
): CreateTaxNoteInput {
  if (
    !Array.isArray(input.lines) ||
    input.lines.length === 0
  ) {
    throw new Error(
      "At least one Tax Note line is required.",
    );
  }

  const originalDocumentType =
    requiredOriginalDocumentType(
      input.originalDocumentType,
    );

  const originalDocumentId =
    requiredString(
      input.originalDocumentId,
      "Original document ID is required.",
    );

  const taxNoteDate = requiredDate(
    input.taxNoteDate,
    "Tax Note date is required and must be valid.",
  );

  const originalDocumentDate =
    optionalDate(
      input.originalDocumentDate,
      "Original document date must be valid.",
    );

  if (
    originalDocumentDate &&
    Date.parse(taxNoteDate) <
      Date.parse(originalDocumentDate)
  ) {
    throw new Error(
      "Tax Note date cannot be before the original document date.",
    );
  }

  return {
    organizationId: requiredString(
      input.organizationId,
      "Organization is required.",
    ),
    financialYearId: requiredString(
      input.financialYearId,
      "Financial year is required.",
    ),
    taxNoteType: requiredTaxNoteType(
      input.taxNoteType,
    ),
    taxNoteDate,
    originalDocumentType,
    originalDocumentId,
    originalDocumentNumber: optionalString(
      input.originalDocumentNumber,
    ),
    originalDocumentDate,
    partyId: requiredString(
      input.partyId,
      "Party is required.",
    ),
    statutoryReasonCode: requiredString(
      input.statutoryReasonCode,
      "Statutory reason code is required.",
    ),
    statutoryReasonDescription: optionalString(
      input.statutoryReasonDescription,
    ),
    referenceNumber: optionalString(
      input.referenceNumber,
    ),
    narration: optionalString(
      input.narration,
    ),
    jurisdictionCode:
      optionalString(
        input.jurisdictionCode,
      ) ?? "IN",
    taxRegimeCode:
      optionalString(
        input.taxRegimeCode,
      ) ?? "GST",
    placeOfSupplyCode: optionalString(
      input.placeOfSupplyCode,
    ),
    supplyType: optionalSupplyType(
      input.supplyType,
    ),
    currencyCode:
      optionalString(input.currencyCode) ??
      "INR",
    legislativeVersionId: optionalString(
      input.legislativeVersionId,
    ),
    determinationSnapshotId: optionalString(
      input.determinationSnapshotId,
    ),
    returnPeriodId: optionalString(
      input.returnPeriodId,
    ),
    returnPeriodCode: optionalString(
      input.returnPeriodCode,
    ),
    lines: input.lines.map(validateLine),
  };
}

export function validateUpdateTaxNote(
  input: UpdateTaxNoteInput,
): UpdateTaxNoteInput {
  const output: UpdateTaxNoteInput = {};

  if (input.organizationId !== undefined) {
    output.organizationId = requiredString(
      input.organizationId,
      "Organization is required.",
    );
  }

  if (input.financialYearId !== undefined) {
    output.financialYearId = requiredString(
      input.financialYearId,
      "Financial year is required.",
    );
  }

  if (input.taxNoteDate !== undefined) {
    output.taxNoteDate = requiredDate(
      input.taxNoteDate,
      "Tax Note date must be valid.",
    );
  }

  if (
    input.originalDocumentNumber !== undefined
  ) {
    output.originalDocumentNumber =
      optionalString(
        input.originalDocumentNumber,
      );
  }

  if (
    input.originalDocumentDate !== undefined
  ) {
    output.originalDocumentDate =
      optionalDate(
        input.originalDocumentDate,
        "Original document date must be valid.",
      );
  }

  if (input.partyId !== undefined) {
    output.partyId = requiredString(
      input.partyId,
      "Party is required.",
    );
  }

  if (
    input.statutoryReasonCode !== undefined
  ) {
    output.statutoryReasonCode =
      requiredString(
        input.statutoryReasonCode,
        "Statutory reason code is required.",
      );
  }

  if (
    input.statutoryReasonDescription !== undefined
  ) {
    output.statutoryReasonDescription =
      optionalString(
        input.statutoryReasonDescription,
      );
  }

  if (input.referenceNumber !== undefined) {
    output.referenceNumber =
      optionalString(input.referenceNumber);
  }

  if (input.narration !== undefined) {
    output.narration =
      optionalString(input.narration);
  }

  if (
    input.jurisdictionCode !== undefined
  ) {
    output.jurisdictionCode =
      requiredString(
        input.jurisdictionCode,
        "Jurisdiction code is required.",
      );
  }

  if (input.taxRegimeCode !== undefined) {
    output.taxRegimeCode =
      requiredString(
        input.taxRegimeCode,
        "Tax regime code is required.",
      );
  }

  if (
    input.placeOfSupplyCode !== undefined
  ) {
    output.placeOfSupplyCode =
      optionalString(
        input.placeOfSupplyCode,
      );
  }

  if (input.supplyType !== undefined) {
    output.supplyType =
      optionalSupplyType(input.supplyType);
  }

  if (input.currencyCode !== undefined) {
    output.currencyCode =
      requiredString(
        input.currencyCode,
        "Currency code is required.",
      );
  }

  if (
    input.legislativeVersionId !== undefined
  ) {
    output.legislativeVersionId =
      optionalString(
        input.legislativeVersionId,
      );
  }

  if (
    input.determinationSnapshotId !== undefined
  ) {
    output.determinationSnapshotId =
      optionalString(
        input.determinationSnapshotId,
      );
  }

  if (input.returnPeriodId !== undefined) {
    output.returnPeriodId =
      optionalString(input.returnPeriodId);
  }

  if (
    input.returnPeriodCode !== undefined
  ) {
    output.returnPeriodCode =
      optionalString(input.returnPeriodCode);
  }

  if (input.lines !== undefined) {
    if (
      !Array.isArray(input.lines) ||
      input.lines.length === 0
    ) {
      throw new Error(
        "At least one Tax Note line is required.",
      );
    }

    output.lines =
      input.lines.map(validateLine);
  }

  return output;
}
