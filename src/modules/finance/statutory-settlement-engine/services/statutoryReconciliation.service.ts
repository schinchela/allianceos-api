import {
  StatutoryReconciliationRepository,
  type StatutoryReconciliationStatus,
} from "../repositories/statutoryReconciliation.repository";

export class StatutoryReconciliationService {
  constructor(
    private readonly repository:
      StatutoryReconciliationRepository,
  ) {}

  list(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    status?: string | null;
  }) {
    return this.repository.list(params);
  }

  summary(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
  }) {
    return this.repository.summary(
      params,
    );
  }

  async run(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    financialYearId?: string | null;
    userId: string | null;
  }) {
    const instructions =
      await this.repository.sourceInstructions(
        params,
      );

    let processedCount = 0;
    let matchedCount = 0;
    let exceptionCount = 0;

    for (const instruction of instructions) {
      const instructionId =
        String(instruction.id);
      const paymentVoucherId =
        instruction.payment_voucher_id
          ? String(
              instruction.payment_voucher_id,
            )
          : null;

      let status:
        StatutoryReconciliationStatus =
        "PENDING";
      let paymentAmount:
        number | null = null;
      let paymentReference:
        string | null = null;
      let observedStatus:
        string | null = null;
      let evidence:
        Record<string, unknown> = {};

      if (!paymentVoucherId) {
        status = "MISSING_PAYMENT";
      } else {
        const payment =
          await this.repository.paymentEvidence(
            paymentVoucherId,
          );

        if (!payment) {
          status = "MISSING_PAYMENT";
        } else {
          paymentAmount = Number(
            payment.total_amount || 0,
          );
          paymentReference =
            payment.reference_number
              ? String(
                  payment.reference_number,
                )
              : null;
          observedStatus =
            payment.status
              ? String(payment.status)
              : null;

          const instructionAmount =
            Number(
              instruction.total_amount ||
                0,
            );
          const amountDifference =
            paymentAmount -
            instructionAmount;

          const amountMatches =
            Math.abs(amountDifference) <
            0.01;

          const instructionReference =
            instruction.payment_reference
              ? String(
                  instruction.payment_reference,
                )
              : null;

          const referenceMatches =
            !instructionReference ||
            !paymentReference ||
            instructionReference ===
              paymentReference;

          const expectedPaid =
            String(instruction.status) ===
            "PAID";
          const paymentLooksPaid =
            observedStatus
              ? [
                  "POSTED",
                  "PAID",
                  "COMPLETED",
                  "APPROVED",
                ].includes(
                  observedStatus.toUpperCase(),
                )
              : false;

          if (!amountMatches) {
            status =
              "AMOUNT_MISMATCH";
          } else if (!referenceMatches) {
            status =
              "REFERENCE_MISMATCH";
          } else if (
            expectedPaid &&
            !paymentLooksPaid
          ) {
            status =
              "STATUS_MISMATCH";
          } else if (
            String(instruction.status) ===
              "FAILED"
          ) {
            status =
              "STATUS_MISMATCH";
          } else {
            status = "MATCHED";
          }

          evidence = {
            paymentVoucherNumber:
              payment.voucher_number ||
              null,
            paymentStatus:
              observedStatus,
            paymentReference,
          };
        }
      }

      const instructionAmount =
        Number(
          instruction.total_amount || 0,
        );

      const amountDifference =
        paymentAmount === null
          ? null
          : paymentAmount -
            instructionAmount;

      await this.repository.upsert({
        tenantId: params.tenantId,
        financeTenantId:
          params.financeTenantId,
        organizationId:
          params.organizationId,
        financialYearId:
          String(
            instruction.financial_year_id,
          ),
        settlementInstructionId:
          instructionId,
        paymentVoucherId,
        reconciliationStatus:
          status,
        instructionAmount,
        paymentAmount,
        amountDifference,
        instructionReference:
          instruction.payment_reference
            ? String(
                instruction.payment_reference,
              )
            : null,
        paymentReference,
        expectedStatus:
          String(instruction.status),
        observedStatus,
        evidence,
        userId: params.userId,
      });

      processedCount += 1;

      if (status === "MATCHED") {
        matchedCount += 1;
      } else {
        exceptionCount += 1;
      }
    }

    return {
      processedCount,
      matchedCount,
      exceptionCount,
    };
  }

  review(params: {
    tenantId: string;
    financeTenantId: string;
    organizationId: string;
    id: string;
    notes: string;
    userId: string | null;
  }) {
    if (!params.notes.trim()) {
      throw new Error(
        "Review notes are required.",
      );
    }

    return this.repository.review(
      params,
    );
  }
}
