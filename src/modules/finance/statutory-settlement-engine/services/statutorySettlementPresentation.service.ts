import type {
  StatutoryLiability,
} from "../entities";
import type {
  StatutorySettlementInstruction,
} from "../providers";

export class StatutorySettlementPresentationService {
  present(
    liabilities: StatutoryLiability[],
    instruction: StatutorySettlementInstruction,
  ) {
    const totalAmount = liabilities.reduce(
      (sum, item) =>
        sum + Number(item.outstandingAmount || 0),
      0,
    );

    return {
      generated: instruction.generated,
      countryCode: instruction.countryCode,
      adapterCode: instruction.adapterCode,
      regime:
        liabilities[0]?.regime ?? null,
      period: liabilities.length
        ? {
            from: liabilities
              .map((item) => item.periodFrom)
              .sort()[0],
            to: liabilities
              .map((item) => item.periodTo)
              .sort()
              .at(-1) ?? null,
          }
        : null,
      dueDate:
        liabilities
          .map((item) => item.dueDate)
          .sort()[0] ?? null,
      currencyCode:
        liabilities[0]?.currencyCode ?? "INR",
      totalAmount,
      paymentReference:
        instruction.paymentReference ?? null,
      reason: instruction.reason,
      liabilities: liabilities.map((item) => ({
        code: item.liabilityCode,
        name: item.liabilityName,
        status: item.status,
        dueDate: item.dueDate,
        taxableAmount:
          Number(item.totalTaxableAmount || 0),
        taxAmount:
          Number(item.totalTaxAmount || 0),
        interestAmount:
          Number(item.totalInterestAmount || 0),
        penaltyAmount:
          Number(item.totalPenaltyAmount || 0),
        feeAmount:
          Number(item.totalFeeAmount || 0),
        outstandingAmount:
          Number(item.outstandingAmount || 0),
      })),
      settlementInstruction:
        instruction.payload,
    };
  }
}
