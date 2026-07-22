import {
  DirectTaxChallanRepository,
} from "../../challan/repositories";

import type {
  DirectTaxChallan,
} from "../../challan/entities";

import type {
  CreateDirectTaxReturnInput,
  DirectTaxReturn,
  DirectTaxReturnChallan,
  DirectTaxReturnListFilter,
  MarkDirectTaxReturnFiledInput,
} from "../entities";

import {
  DirectTaxReturnRepository,
} from "../repositories";

function createId(
  prefix: string,
): string {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "")}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function generateReturnNumber(
  input: CreateDirectTaxReturnInput,
): string {
  const datePart = new Date()
    .toISOString()
    .slice(0, 10)
    .replace(/-/g, "");

  return [
    "DTXRET",
    input.formCode,
    input.sectionReference.replace(/[^A-Za-z0-9]/g, ""),
    datePart,
  ].join("-");
}

function uniqueValues(
  values: Array<string | null | undefined>,
): string[] {
  return Array.from(
    new Set(
      values
        .filter((value): value is string => Boolean(value))
        .map((value) => value.trim())
        .filter(Boolean),
    ),
  );
}

export class DirectTaxReturnService {
  constructor(
    private readonly repository: DirectTaxReturnRepository,
    private readonly challanRepository: DirectTaxChallanRepository,
  ) {}

  async create(
    input: CreateDirectTaxReturnInput,
    userId?: string | null,
  ): Promise<DirectTaxReturn> {
    const challans = await this.loadChallans(input);
    this.ensureChallanCompatibility(input, challans);

    const now = nowIso();
    const returnId = createId("dtx_ret");

    const returnChallans: DirectTaxReturnChallan[] =
      challans.map((challan) => ({
        id: createId("dtx_ret_chl"),
        returnId,
        challanId: challan.id,
        challanNumber: challan.challanNumber,
        challanCode: challan.challanCode,
        sectionReference: challan.sectionReference,
        legacySectionReference:
          challan.legacySectionReference ?? null,
        totalAmount: challan.totalAmount,
        createdAt: now,
        createdBy: userId ?? null,
      }));

    const returnRecord: DirectTaxReturn = {
      id: returnId,
      tenantId: input.tenantId,
      financeTenantId: input.financeTenantId,
      organizationId: input.organizationId,
      financialYearId: input.financialYearId,
      returnNumber:
        input.returnNumber ??
        generateReturnNumber(input),
      returnType: input.returnType,
      formCode: input.formCode,
      sectionReference: input.sectionReference,
      legacySectionReference:
        input.legacySectionReference ?? null,
      assessmentYear: input.assessmentYear ?? null,
      quarter: input.quarter ?? null,
      periodFrom: input.periodFrom,
      periodTo: input.periodTo,
      status: "DRAFT",
      filedAt: null,
      acknowledgementNumber: null,
      filingReferenceNumber: null,
      totalChallans: challans.length,
      totalDeductees: this.countDeductees(challans),
      totalTaxableAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalTaxableAmount,
        0,
      ),
      totalTaxAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalTaxAmount,
        0,
      ),
      totalSurchargeAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalSurchargeAmount,
        0,
      ),
      totalCessAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalCessAmount,
        0,
      ),
      totalInterestAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalInterestAmount,
        0,
      ),
      totalFeeAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalFeeAmount,
        0,
      ),
      totalAmount: challans.reduce(
        (total, challan) =>
          total + challan.totalAmount,
        0,
      ),
      remarks: input.remarks ?? null,
      metadata: {
        ...(input.metadata ?? {}),
        sectionReference: input.sectionReference,
        legacySectionReference:
          input.legacySectionReference ?? null,
        challanIds: input.challanIds,
      },
      challans: returnChallans,
      createdAt: now,
      updatedAt: now,
      createdBy: userId ?? null,
      updatedBy: userId ?? null,
    };

    return this.repository.create(returnRecord);
  }

  async list(
    filters: DirectTaxReturnListFilter,
  ): Promise<DirectTaxReturn[]> {
    return this.repository.list(filters);
  }

  async findById(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
  }): Promise<DirectTaxReturn> {
    const returnRecord =
      await this.repository.findById(params);

    if (!returnRecord) {
      throw new Error("Direct tax return not found.");
    }

    return returnRecord;
  }

  async markReady(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
  }): Promise<DirectTaxReturn> {
    const returnRecord = await this.findById(params);

    if (returnRecord.status !== "DRAFT") {
      throw new Error("Only DRAFT returns can be marked READY.");
    }

    await this.repository.updateStatus({
      ...params,
      status: "READY",
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  async markFiled(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
    input: MarkDirectTaxReturnFiledInput;
  }): Promise<DirectTaxReturn> {
    const returnRecord = await this.findById(params);

    if (
      returnRecord.status !== "READY" &&
      returnRecord.status !== "DRAFT"
    ) {
      throw new Error("Only DRAFT or READY returns can be filed.");
    }

    await this.repository.updateStatus({
      tenantId: params.tenantId,
      financeTenantId: params.financeTenantId,
      id: params.id,
      status: "FILED",
      filedAt:
        params.input.filedAt ??
        nowIso(),
      acknowledgementNumber:
        params.input.acknowledgementNumber,
      filingReferenceNumber:
        params.input.filingReferenceNumber,
      remarks: params.input.remarks,
      updatedBy: params.userId ?? null,
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  async markRevised(params: {
    tenantId: string;
    financeTenantId: string;
    id: string;
    userId?: string | null;
    remarks?: string | null;
  }): Promise<DirectTaxReturn> {
    const returnRecord = await this.findById(params);

    if (returnRecord.status !== "FILED") {
      throw new Error("Only FILED returns can be marked REVISED.");
    }

    await this.repository.updateStatus({
      ...params,
      status: "REVISED",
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
  }): Promise<DirectTaxReturn> {
    const returnRecord = await this.findById(params);

    if (
      returnRecord.status === "FILED" ||
      returnRecord.status === "REVISED"
    ) {
      throw new Error("Filed or revised returns cannot be cancelled.");
    }

    await this.repository.updateStatus({
      ...params,
      status: "CANCELLED",
      updatedAt: nowIso(),
    });

    return this.findById(params);
  }

  private async loadChallans(
    input: CreateDirectTaxReturnInput,
  ): Promise<DirectTaxChallan[]> {
    const challans = await Promise.all(
      input.challanIds.map((challanId) =>
        this.challanRepository.findById(
          input.tenantId,
          input.financeTenantId,
          challanId,
        ),
      ),
    );

    const missingIndex = challans.findIndex(
      (challan) => !challan,
    );

    if (missingIndex >= 0) {
      throw new Error(
        `Direct tax challan not found: ${input.challanIds[missingIndex]}.`,
      );
    }

    return challans as DirectTaxChallan[];
  }

  private ensureChallanCompatibility(
    input: CreateDirectTaxReturnInput,
    challans: DirectTaxChallan[],
  ): void {
    for (const challan of challans) {
      if (challan.organizationId !== input.organizationId) {
        throw new Error(
          "All challans must belong to the same organization as the return.",
        );
      }

      if (challan.financialYearId !== input.financialYearId) {
        throw new Error(
          "All challans must belong to the same financial year as the return.",
        );
      }

      if (challan.sectionReference !== input.sectionReference) {
        throw new Error(
          "All challans must have the same new Act section reference as the return header.",
        );
      }

      if (
        challan.status !== "PAID" &&
        challan.status !== "SUBMITTED"
      ) {
        throw new Error(
          "Only SUBMITTED or PAID challans can be attached to a return.",
        );
      }
    }
  }

  private countDeductees(
    challans: DirectTaxChallan[],
  ): number {
    return uniqueValues(
      challans.flatMap((challan) =>
        challan.lines.map(
          (line) =>
            line.partyId ??
            line.pan ??
            line.partyName ??
            null,
        ),
      ),
    ).length;
  }
}