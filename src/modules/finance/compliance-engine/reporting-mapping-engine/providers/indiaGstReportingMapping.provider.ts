import type {
  ReportingMappingDirection,
  ReportingMappingInput,
  ReportingMappingLine,
  ReportingMappingResult,
} from "../entities";

import type {
  ReportingMappingProvider,
  ReportingMappingProviderInfo,
} from "./reportingMapping.provider";

interface ReportLineDefinition {
  reportCode: string;
  reportName: string;
  scheduleCode: string;
  scheduleName: string;
  lineCode: string;
  lineName: string;
  bucketCode?: string | null;
  bucketName?: string | null;
}

function directionFor(input: ReportingMappingInput): ReportingMappingDirection {
  if (input.taxDirection === "INPUT") return "ITC";
  if (input.taxDirection === "OUTPUT") return "OUTWARD";

  return "OTHER";
}

function gstr3bLineFor(input: ReportingMappingInput): ReportLineDefinition {
  if (input.taxDirection === "INPUT") {
    return {
      reportCode: "GSTR3B",
      reportName: "GSTR-3B",
      scheduleCode: "4A",
      scheduleName: "Eligible ITC",
      lineCode: "4A_5_ALL_OTHER_ITC",
      lineName: "All other ITC",
      bucketCode: "4A5",
      bucketName: "All other ITC",
    };
  }

  if (input.isExport || input.natureOfSupply === "EXPORT") {
    return {
      reportCode: "GSTR3B",
      reportName: "GSTR-3B",
      scheduleCode: "3.1(b)",
      scheduleName: "Zero-rated outward taxable supplies",
      lineCode: "ZERO_RATED_SUPPLIES",
      lineName: "Zero-rated supplies",
      bucketCode: "3_1_B",
      bucketName: "Zero-rated supplies",
    };
  }

  return {
    reportCode: "GSTR3B",
    reportName: "GSTR-3B",
    scheduleCode: "3.1(a)",
    scheduleName: "Outward taxable supplies",
    lineCode: "OUTWARD_TAXABLE_SUPPLIES",
    lineName:
      "Outward taxable supplies other than zero rated, nil rated and exempted",
    bucketCode: "3_1_A",
    bucketName: "Outward taxable supplies",
  };
}

function gstr1LineFor(input: ReportingMappingInput): ReportLineDefinition {
  if (input.isExport || input.natureOfSupply === "EXPORT") {
    return {
      reportCode: "GSTR1",
      reportName: "GSTR-1",
      scheduleCode: "6A",
      scheduleName: "Exports",
      lineCode: "EXPORT_INVOICES",
      lineName: "Export invoices",
      bucketCode: "EXPORTS",
      bucketName: "Exports",
    };
  }

  const recipientRegistered =
    input.metadata
      ?.recipientRegistered ===
    true;

  if (recipientRegistered) {
    return {
      reportCode: "GSTR1",
      reportName: "GSTR-1",
      scheduleCode: "B2B",
      scheduleName: "B2B invoices",
      lineCode: "B2B_TAXABLE_SUPPLIES",
      lineName: "B2B taxable supplies",
      bucketCode: "B2B",
      bucketName: "B2B",
    };
  }

  return {
    reportCode: "GSTR1",
    reportName: "GSTR-1",
    scheduleCode: "B2C",
    scheduleName: "B2C invoices",
    lineCode: "B2C_TAXABLE_SUPPLIES",
    lineName: "B2C taxable supplies",
    bucketCode: "B2C",
    bucketName: "B2C",
  };
}

export class IndiaGstReportingMappingProvider
  implements ReportingMappingProvider
{
  readonly info: ReportingMappingProviderInfo = {
    providerCode: "INDIA_GST_REPORTING_MAPPING_2017",
    providerName: "India GST Reporting Mapping Provider",
    countryCode: "IN",
    lawCode: "INDIA_GST",
    lawVersion: "2017",
    effectiveFrom: "2017-07-01",
    effectiveTo: null,
    priority: 100,
    enabled: true,
  };

  supports(input: ReportingMappingInput): boolean {
    return (
      input.countryCode === "IN" &&
      input.lawCode === "INDIA_GST" &&
      input.lawVersion === "2017"
    );
  }

  async determine(
    input: ReportingMappingInput,
  ): Promise<ReportingMappingResult> {
    const direction = directionFor(input);

    const mappings: ReportingMappingLine[] = [
      this.createMapping(
        gstr3bLineFor(input),
        direction,
        input,
      ),
    ];
    if (input.taxDirection === "INPUT") {
  mappings.push(
    this.createMapping(
      {
        reportCode: "PURCHASE_REGISTER",
        reportName: "Purchase Register",
        scheduleCode: "PURCHASES",
        scheduleName: "Purchases",
        lineCode: "PURCHASES",
        lineName: "Purchases",
        bucketCode: "PURCHASES",
        bucketName: "Purchases",
      },
      direction,
      input,
    ),
  );

  mappings.push(
  this.createMapping(
    {
      reportCode: "ITC_REGISTER",
      reportName: "ITC Register",
      scheduleCode: "ITC_ELIGIBLE",
      scheduleName: "Eligible ITC",
      lineCode: "ITC_ELIGIBLE",
      lineName: "Eligible ITC",
      bucketCode: "ITC_ELIGIBLE",
      bucketName: "Eligible ITC",
    },
    direction,
    input,
  ),
);
}
    if (input.taxDirection === "OUTPUT") {
      mappings.push(
        this.createMapping(
          gstr1LineFor(input),
          direction,
          input,
        ),
      );

      mappings.push(
  this.createMapping(
    {
      reportCode: "SALES_REGISTER",
      reportName: "Sales Register",
      scheduleCode: "SALES",
      scheduleName: "Sales",
      lineCode: "SALES",
      lineName: "Sales",
      bucketCode: "SALES",
      bucketName: "Sales",
    },
    direction,
    input,
  ),
);
    }

    return {
      mappingCode: "INDIA_GST_REPORTING_MAPPING",
      mappingName: "India GST Reporting Mapping",
      countryCode: input.countryCode,
      lawCode: input.lawCode,
      lawVersion: input.lawVersion,
      mappings,
      explanation:
        "Transaction mapped to applicable India GST statutory reporting schedules.",
      metadata: {
        providerCode: this.info.providerCode,
        mappingCount: mappings.length,
      },
    };
  }

  private createMapping(
    definition: ReportLineDefinition,
    direction: ReportingMappingDirection,
    input: ReportingMappingInput,
  ): ReportingMappingLine {
    return {
      reportCode: definition.reportCode,
      reportName: definition.reportName,
      scheduleCode: definition.scheduleCode,
      scheduleName: definition.scheduleName,
      lineCode: definition.lineCode,
      lineName: definition.lineName,
      bucketCode: definition.bucketCode ?? null,
      bucketName: definition.bucketName ?? null,
      direction,
      amount: input.amount,
      legalReference: "GST return reporting framework",
      metadata: {
        transactionType: input.transactionType,
        taxDirection: input.taxDirection,
        natureOfSupply: input.natureOfSupply ?? null,
        itcStatus: input.itcStatus ?? null,
        recipientRegistered:
          input.metadata
            ?.recipientRegistered ===
          true,
        recipientGstin:
          input.metadata
            ?.recipientGstin ??
          null,
      },
    };
  }
}