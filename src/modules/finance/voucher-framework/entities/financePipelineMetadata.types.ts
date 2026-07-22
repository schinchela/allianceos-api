/**
 * AllianceOS Finance
 * Voucher Framework
 *
 * Package:
 * FIN-VCH-003B
 */

export interface FinancePipelineMetadata {
  frameworkMode?: "EXECUTE" | "OBSERVE";

  userId?: string;

  db?: D1Database;

  onPostingCreated?: (
    postingRequestId: string,
  ) => Promise<void>;

  buildReportingInput?: (input: {
    postingRequestId: string;
    taxDetermination: unknown;
  }) => unknown;
}