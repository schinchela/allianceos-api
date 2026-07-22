import type {
  CreateDirectTaxChallanInput,
  DirectTaxChallan,
  DirectTaxChallanLine,
  DirectTaxChallanListFilter,
  MarkDirectTaxChallanPaidInput,
} from "../entities";

import {
  DirectTaxChallanRepository,
} from "../repositories";

function createId(
  prefix: string,
): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function calculateLineTotal(
  line: {
    taxAmount: number;
    surchargeAmount?: number;
    cessAmount?: number;
    interestAmount?: number;
    penaltyAmount?: number;
    feeAmount?: number;
  },
): number {
  return (
    Number(line.taxAmount ?? 0) +
    Number(line.surchargeAmount ?? 0) +
    Number(line.cessAmount ?? 0) +
    Number(line.interestAmount ?? 0) +
    Number(line.penaltyAmount ?? 0) +
    Number(line.feeAmount ?? 0)
  );
}

function generateChallanNumber(
  input: CreateDirectTaxChallanInput,
): string {
  const datePart = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  return [
    "DTX",
    input.challanCode,
    input.sectionReference.replace(/[^A-Za-z0-9]/g, ""),
    datePart,
  ].join("-");
}

export class DirectTaxChallanService {
  constructor(
    private readonly repository: DirectTaxChallanRepository,
  ) {}

  async create(
    input: CreateDirectTaxChallanInput,
    userId?: string | null,
  ): Promise<DirectTaxChallan> {
    this.ensureLineCompatibility(input);

    const now = nowIso();
    const challanId = createId("dtx_chl");

    const lines: DirectTaxChallanLine[] =
      input.lines.map((line, index) => {
        const totalAmount = calculateLineTotal(line);

        return {
          id: createId("dtx_chl_line"),
          challanId,
          lineNumber: index + 1,
          sourceType: line.sourceType ?? "MANUAL",
          sourceDocumentId: line.sourceDocumentId ?? null,
          sourceLineId: line.sourceLineId ?? null,
          partyId: line.partyId ?? null,
          partyName: line.partyName ?? null,
          pan: line.pan ?? null,
          paymentNatureCode: line.paymentNatureCode,
          withholdingCode: line.withholdingCode,
          challanCode: line.challanCode,
          sectionReference: line.sectionReference,
          legacySectionReference:
            line.legacySectionReference ?? null,
          taxableAmount: line.taxableAmount,
          taxAmount: line.taxAmount,
          surchargeAmount: line.surchargeAmount ?? 0,
          cessAmount: line.cessAmount ?? 0,
          interestAmount: line.interestAmount ?? 0,
          penaltyAmount: line.penaltyAmount ?? 0,
          feeAmount: line.feeAmount ?? 0,
          totalAmount,
          metadata: line.metadata,
          createdAt: now,
          createdBy: userId ?? null,
        };
      });

    const challan: DirectTaxChallan = {
      id: challanId,
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      challanNumber:
        input.challanNumber ??
        generateChallanNumber(input),
      challanCode: input.challanCode,
      sectionReference: input.sectionReference,
      legacySectionReference:
        input.legacySectionReference ?? null,
      assessmentYear: input.assessmentYear ?? null,
      taxPeriodFrom: input.taxPeriodFrom,
      taxPeriodTo: input.taxPeriodTo,
      dueDate: input.dueDate ?? null,
      paymentDate: null,
      cin: null,
      bsrCode: null,
      bankReferenceNumber: null,
      status: "DRAFT",
      totalTaxableAmount: lines.reduce(
        (total, line) => total + line.taxableAmount,
        0,
      ),
      totalTaxAmount: lines.reduce(
        (total, line) => total + line.taxAmount,
        0,
      ),
      totalSurchargeAmount: lines.reduce(
        (total, line) => total + line.surchargeAmount,
        0,
      ),
      totalCessAmount: lines.reduce(
        (total, line) => total + line.cessAmount,
        0,
      ),
      totalInterestAmount: lines.reduce(
        (total, line) => total + line.interestAmount,
        0,
      ),
      totalPenaltyAmount: lines.reduce(
        (total, line) => total + line.penaltyAmount,
        0,
      ),
      totalFeeAmount: lines.reduce(
        (total, line) => total + line.feeAmount,
        0,
      ),
      totalAmount: lines.reduce(
        (total, line) => total + line.totalAmount,
        0,
      ),
      remarks: input.remarks ?? null,
      metadata: {
        ...(input.metadata ?? {}),
        sectionReference: input.sectionReference,
        legacySectionReference:
          input.legacySectionReference ?? null,
      },
      lines,
      createdAt: now,
      updatedAt: now,
      createdBy: userId ?? null,
      updatedBy: userId ?? null,
    };

    return this.repository.create(challan);
  }

  async list(
    filters: DirectTaxChallanListFilter,
  ): Promise<DirectTaxChallan[]> {
    return this.repository.list(filters);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
  }): Promise<DirectTaxChallan> {
    const challan = await this.repository.findById(
      params.tenantId,
      params.financeTenantId,
      params.id,
    );

    if (!challan) {
      throw new Error("Direct tax challan not found.");
    }

    return challan;
  }

  async markReady(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
  }): Promise<DirectTaxChallan> {
    const challan = await this.findById(params);

    if (challan.status !== "DRAFT") {
      throw new Error("Only DRAFT challans can be marked READY.");
    }

    await this.repository.updateStatus({
      ...params,
      status: "READY",
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  async markSubmitted(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
  }): Promise<DirectTaxChallan> {
    const challan = await this.findById(params);

    if (challan.status !== "READY") {
      throw new Error("Only READY challans can be marked SUBMITTED.");
    }

    await this.repository.updateStatus({
      ...params,
      status: "SUBMITTED",
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  async markPaid(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
    input: MarkDirectTaxChallanPaidInput;
  }): Promise<DirectTaxChallan> {
    const challan = await this.findById(params);

    if (
      challan.status !== "READY" &&
      challan.status !== "SUBMITTED"
    ) {
      throw new Error("Only READY or SUBMITTED challans can be marked PAID.");
    }

    await this.repository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      id: params.id,
      status: "PAID",
      paymentDate: params.input.paymentDate,
      cin: params.input.cin,
      bsrCode: params.input.bsrCode,
      bankReferenceNumber:
        params.input.bankReferenceNumber,
      remarks: params.input.remarks,
      updatedBy: params.userId ?? null,
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  async cancel(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
    remarks?: string | null;
  }): Promise<DirectTaxChallan> {
    const challan = await this.findById(params);

    if (challan.status === "PAID") {
      throw new Error("Paid challans cannot be cancelled.");
    }

    await this.repository.updateStatus({
      ...params,
      status: "CANCELLED",
      remarks: params.remarks,
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  private ensureLineCompatibility(
    input: CreateDirectTaxChallanInput,
  ): void {
    for (const line of input.lines) {
      if (line.challanCode !== input.challanCode) {
        throw new Error(
          "All challan lines must have the same challan code as the challan header.",
        );
      }

      if (line.sectionReference !== input.sectionReference) {
        throw new Error(
          "All challan lines must have the same new Act section reference as the challan header.",
        );
      }
    }
  }
}