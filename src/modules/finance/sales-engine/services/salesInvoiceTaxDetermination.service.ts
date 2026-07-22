import type {
  CreateSalesInvoiceInput,
  CreateSalesInvoiceLineInput,
} from "../entities";
import {
  createTaxDeterminationService,
} from "../../tax-determination-engine";
import type {
  TaxDeterminationResult,
} from "../../tax-determination-engine";

export interface SalesInvoiceLineTaxSnapshot {
  lineNumber: number;
  classificationSystem: "HSN" | "SAC";
  requestedClassificationCode: string;
  description: string;
  status: "DETERMINED";
  totalRate: number;
  components: Array<{
    componentCode:
      | "CGST"
      | "SGST"
      | "IGST"
      | "UTGST"
      | "CESS";
    rate: number | null;
    amount?: number | null;
  }>;
  providerCode: "INDIA_GST";
  activationId: string | null;
  sourceRecordId: string | null;
  notificationNumber: string | null;
  notificationDate: string | null;
  notificationSerialNumber: string | null;
  scheduleCode: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  warnings: string[];
  missingFacts: string[];
  explanation: string;
}

export interface SalesInvoiceTaxSnapshot {
  schemaVersion: "1.0";
  jurisdictionCode: "IN";
  taxRegimeCode: "GST";
  determinedAt: string;
  invoiceDate: string;
  supplyType:
    | "INTRA_STATE"
    | "INTER_STATE"
    | "UNION_TERRITORY";
  status: "DETERMINED";
  lines: SalesInvoiceLineTaxSnapshot[];
}

export interface SalesInvoiceTaxPreview {
  input: CreateSalesInvoiceInput;
  snapshot: SalesInvoiceTaxSnapshot;
}

function isTaxableLine(
  line: CreateSalesInvoiceLineInput,
): boolean {
  return (
    line.itemType === "GOODS" ||
    line.itemType === "SERVICE"
  );
}

function classificationSystem(
  line: CreateSalesInvoiceLineInput,
): "HSN" | "SAC" {
  if (line.classificationSystem) {
    return line.classificationSystem;
  }

  return line.itemType === "SERVICE"
    ? "SAC"
    : "HSN";
}

export class SalesInvoiceTaxDeterminationService {
  constructor(
    private readonly db: D1Database,
  ) {}

  async determineCreateInput(
    input: CreateSalesInvoiceInput,
  ): Promise<SalesInvoiceTaxPreview> {
    const requestedJurisdictionCode =
      input.jurisdictionCode
        ?.trim()
        .toUpperCase() ??
      "IN";
    const requestedTaxRegimeCode =
      input.taxRegimeCode
        ?.trim()
        .toUpperCase() ??
      "GST";

    if (
      requestedJurisdictionCode !==
      "IN"
    ) {
      throw new Error(
        "Sales GST determination currently requires jurisdictionCode 'IN'.",
      );
    }

    if (
      requestedTaxRegimeCode !==
      "GST"
    ) {
      throw new Error(
        "Sales GST determination currently requires taxRegimeCode 'GST'.",
      );
    }

    const jurisdictionCode:
      "IN" = "IN";
    const taxRegimeCode:
      "GST" = "GST";
    const supplyType =
      input.taxSupplyType ??
      "INTRA_STATE";
    const determinationService =
      createTaxDeterminationService(
        this.db,
      );

    const determinedLines:
      CreateSalesInvoiceLineInput[] = [];
    const snapshots:
      SalesInvoiceLineTaxSnapshot[] = [];

    for (
      let index = 0;
      index < input.lines.length;
      index += 1
    ) {
      const line = input.lines[index]!;
      const lineNumber = index + 1;

      if (!isTaxableLine(line)) {
        determinedLines.push({
          ...line,
          taxRate:
            line.taxRate ?? 0,
        });
        continue;
      }

      const code =
        line.hsnSacCode
          ?.replace(/\s+/gu, "")
          .trim();

      if (!code) {
        throw new Error(
          `Line ${lineNumber}: hsnSacCode is required for automatic tax determination.`,
        );
      }

      const system =
        classificationSystem(line);
      const result =
        await determinationService.determine({
          requestId:
            `SALES_INVOICE_CREATE:${lineNumber}`,
          sourceModule: "SALES",
          sourceDocumentType:
            "SALES_INVOICE",
          sourceLineId:
            String(lineNumber),
          jurisdictionCode,
          taxRegimeCode,
          classificationSystem:
            system,
          classificationCode:
            code,
          description:
            line.description,
          effectiveOn:
            input.invoiceDate,
          supplyType,
          reverseCharge:
            false,
          ...(line.taxFacts
            ? {
                facts:
                  line.taxFacts,
              }
            : {}),
        });

      if (
        result.status !==
          "DETERMINED" ||
        !result.selected ||
        result.selected
          .rateBreakup
          .totalRate === null
      ) {
        const missing =
          result.missingFacts.length > 0
            ? ` Missing facts: ${result.missingFacts.join(", ")}.`
            : "";
        throw new Error(
          `Line ${lineNumber}: GST determination is ${result.status}.${missing} ${result.explanation}`.trim(),
        );
      }

      const selected =
        result.selected;
      const totalRate =
        selected.rateBreakup.totalRate;

      if (totalRate === null) {
        throw new Error(
          `Line ${lineNumber}: the selected tax determination does not contain a total tax rate.`,
        );
      }

      determinedLines.push({
        ...line,
        classificationSystem:
          system,
        hsnSacCode:
          code,
        taxRate:
          totalRate,
      });

      if (
        selected.provenance.providerCode !==
        "INDIA_GST"
      ) {
        throw new Error(
          `Line ${lineNumber}: unsupported tax provider '${selected.provenance.providerCode}'.`,
        );
      }

      const supportedComponents =
        new Set([
          "CGST",
          "SGST",
          "IGST",
          "UTGST",
          "CESS",
        ] as const);

      const components =
        selected.rateBreakup.components.map(
          (component) => {
            if (
              !supportedComponents.has(
                component.componentCode as
                  | "CGST"
                  | "SGST"
                  | "IGST"
                  | "UTGST"
                  | "CESS",
              )
            ) {
              throw new Error(
                `Line ${lineNumber}: unsupported GST component '${component.componentCode}'.`,
              );
            }

            return {
              ...component,
              componentCode:
                component.componentCode as
                  | "CGST"
                  | "SGST"
                  | "IGST"
                  | "UTGST"
                  | "CESS",
            };
          },
        );

      snapshots.push({
        lineNumber,
        classificationSystem:
          system,
        requestedClassificationCode:
          code,
        description:
          line.description,
        status:
          "DETERMINED",
        totalRate,
        components,
        providerCode:
          "INDIA_GST",
        activationId:
          selected.provenance.activationId ??
          null,
        sourceRecordId:
          selected.provenance.sourceRecordId ??
          null,
        notificationNumber:
          selected.provenance.notificationNumber ??
          null,
        notificationDate:
          selected.provenance.notificationDate ??
          null,
        notificationSerialNumber:
          selected.provenance.notificationSerialNumber ??
          null,
        scheduleCode:
          selected.provenance.scheduleCode ??
          null,
        effectiveFrom:
          selected.provenance.effectiveFrom ??
          null,
        effectiveTo:
          selected.provenance.effectiveTo ??
          null,
        warnings:
          result.warnings,
        missingFacts:
          result.missingFacts,
        explanation:
          result.explanation,
      });
    }

    const snapshot:
      SalesInvoiceTaxSnapshot = {
      schemaVersion: "1.0",
      jurisdictionCode,
      taxRegimeCode,
      determinedAt:
        new Date().toISOString(),
      invoiceDate:
        input.invoiceDate,
      supplyType,
      status: "DETERMINED",
      lines:
        snapshots,
    };

    return {
      input: {
        ...input,
        jurisdictionCode,
        taxRegimeCode,
        taxSupplyType:
          supplyType,
        taxProfileSnapshot:
          JSON.stringify(snapshot),
        lines:
          determinedLines,
      },
      snapshot,
    };
  }

  static parseSnapshot(
    value: string | null | undefined,
  ): SalesInvoiceTaxSnapshot | null {
    if (!value) {
      return null;
    }

    try {
      const parsed =
        JSON.parse(value) as
          Partial<SalesInvoiceTaxSnapshot>;

      if (
        parsed.schemaVersion !==
          "1.0" ||
        parsed.jurisdictionCode !==
          "IN" ||
        parsed.taxRegimeCode !==
          "GST" ||
        parsed.status !==
          "DETERMINED" ||
        !Array.isArray(parsed.lines)
      ) {
        return null;
      }

      const validLines =
        parsed.lines.every(
          (line) =>
            line &&
            line.status ===
              "DETERMINED" &&
            (
              line.classificationSystem ===
                "HSN" ||
              line.classificationSystem ===
                "SAC"
            ) &&
            typeof line
              .requestedClassificationCode ===
              "string" &&
            typeof line.totalRate ===
              "number" &&
            Array.isArray(
              line.components,
            ) &&
            line.components.every(
              (component) =>
                component &&
                [
                  "CGST",
                  "SGST",
                  "IGST",
                  "UTGST",
                  "CESS",
                ].includes(
                  component
                    .componentCode,
                ),
            ),
        );

      if (!validLines) {
        return null;
      }

      return parsed as
        SalesInvoiceTaxSnapshot;
    } catch {
      return null;
    }
  }

  static ensurePostableSnapshot(
    input: CreateSalesInvoiceInput | {
      invoiceDate: string;
      taxProfileSnapshot?: string | null;
      lines?: Array<{
        itemType: string;
        hsnSacCode?: string | null;
        taxRate: number;
      }>;
    },
  ): void {
    const applicableLines =
      (input.lines ?? []).filter(
        (line) =>
          line.itemType === "GOODS" ||
          line.itemType === "SERVICE",
      );

    if (
      applicableLines.length === 0
    ) {
      return;
    }

    const snapshot =
      this.parseSnapshot(
        input.taxProfileSnapshot,
      );

    if (!snapshot) {
      throw new Error(
        "A complete sales invoice tax determination snapshot is required before posting.",
      );
    }

    if (
      snapshot.invoiceDate !==
      input.invoiceDate
    ) {
      throw new Error(
        "The sales invoice tax snapshot is stale because the invoice date changed.",
      );
    }

    if (
      snapshot.lines.length !==
      applicableLines.length
    ) {
      throw new Error(
        "The sales invoice tax snapshot is incomplete.",
      );
    }

    for (
      let index = 0;
      index <
      applicableLines.length;
      index += 1
    ) {
      const line =
        applicableLines[index]!;
      const stored =
        snapshot.lines[index]!;

      if (
        stored.requestedClassificationCode !==
        (line.hsnSacCode ?? "")
      ) {
        throw new Error(
          `The tax snapshot is stale for taxable line ${index + 1}.`,
        );
      }

      if (
        line.taxRate === undefined
      ) {
        throw new Error(
          `Tax rate is missing for taxable line ${index + 1}.`,
        );
      }

      if (
        Math.abs(
          stored.totalRate -
          line.taxRate,
        ) > 0.000001
      ) {
        throw new Error(
          `The stored tax rate does not match taxable line ${index + 1}.`,
        );
      }
    }
  }
}
