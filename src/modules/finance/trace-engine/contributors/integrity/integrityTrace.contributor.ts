import type { TraceContributor } from "../traceContributor.types";

export class IntegrityTraceContributor implements TraceContributor {
  readonly code = "INTEGRITY_TRACE";
  readonly label = "Integrity Trace";

  async contribute(params: Parameters<TraceContributor["contribute"]>[0]) {
    const hasPosting = params.trace.posting !== null;
    const hasBalancedLedger = this.hasBalancedLedger(params.trace.ledger);

    params.trace.integrity = {
      voucherHash: null,
      postingHash: null,
      ledgerHash: null,
      reportingHash: null,
      auditHash: null,
      overallStatus:
        hasPosting && hasBalancedLedger
          ? "VALID"
          : hasPosting
            ? "WARNING"
            : "STALE",
      verifiedAt: params.context.generatedAt,
    };
  }

  private hasBalancedLedger(
    ledger: Array<{ debit: number; credit: number }>,
  ): boolean {
    if (ledger.length === 0) {
      return false;
    }

    const debit = ledger.reduce((sum, line) => sum + Number(line.debit || 0), 0);
    const credit = ledger.reduce(
      (sum, line) => sum + Number(line.credit || 0),
      0,
    );

    return Math.abs(debit - credit) <= 0.01;
  }
}